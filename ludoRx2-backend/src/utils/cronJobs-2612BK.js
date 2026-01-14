import cron from "node-cron";
import db from "../config/db.js";
import { formatISTDateTimeForSQL, formatISTDateForSQL, getISTDateTime } from "./istDateTime.js";

/**
 * Check and finish expired boards based on endTime.
 * Runs daily at 12:00 AM IST.
 *
 * Assumptions:
 * - process.env.TZ = "Asia/Kolkata" is set at process start
 * - endTime represents the first instant the board is invalid (exclusive)
 */
export const checkExpiredBoards = async () => {
  const connection = await db.getConnection();

  try {
    const now = new Date(); // IST (because TZ is set)
    console.log(`[Cron Job] Checking expired boards at ${now.toISOString()}`);

    /**
     * Since this cron runs at 00:00 IST:
     * - endTime = 26-12-2025 23:59:59  → expired
     * - endTime = 27-12-2025 00:00:00  → expired
     *
     * So a simple endTime <= NOW() is sufficient.
     */
    const [expiredBoards] = await connection.execute(
      `
      SELECT
        id,
        player1,
        player2,
        player3,
        player4,
        winner1,
        winner2,
        winner3,
        loser
      FROM boards
      WHERE endTime IS NOT NULL
        AND endTime <= NOW()
        AND status != 'finished'
      `
    );

    if (expiredBoards.length === 0) {
      console.log("[Cron Job] No expired boards found");
      return;
    }

    console.log(`[Cron Job] Found ${expiredBoards.length} expired board(s)`);

    await connection.beginTransaction();

    for (const board of expiredBoards) {
      const hasAllWinners =
        board.winner1 && board.winner2 && board.winner3;

      if (!hasAllWinners) {
        // Collect all players
        const players = [
          board.player1,
          board.player2,
          board.player3,
          board.player4,
        ].filter(Boolean);

        // Fetch total moves per player
        const [playerMoves] = await connection.execute(
          `
          SELECT
            ml.playerId,
            SUM(CASE WHEN ml.actualMoves > 0 THEN ml.actualMoves ELSE 0 END) AS totalMoves
          FROM moveLogs ml
          WHERE ml.boardId = ?
            AND ml.actualMoves IS NOT NULL
          GROUP BY ml.playerId
          `,
          [board.id]
        );

        const movesMap = new Map();
        for (const row of playerMoves) {
          movesMap.set(row.playerId, Number(row.totalMoves) || 0);
        }

        // Ensure all players exist in map
        for (const playerId of players) {
          if (!movesMap.has(playerId)) {
            movesMap.set(playerId, 0);
          }
        }

        // Sort players by moves (desc)
        const sortedPlayers = players
          .map(playerId => ({
            playerId,
            moves: movesMap.get(playerId),
          }))
          .sort((a, b) => b.moves - a.moves);

        const winner1 = sortedPlayers[0]?.playerId ?? null;
        const winner2 = sortedPlayers[1]?.playerId ?? null;
        const winner3 = sortedPlayers[2]?.playerId ?? null;
        const loser =
          sortedPlayers.length >= 4
            ? sortedPlayers[3].playerId
            : sortedPlayers[sortedPlayers.length - 1]?.playerId ?? null;

        await connection.execute(
          `
          UPDATE boards
          SET
            winner1 = ?,
            winner2 = ?,
            winner3 = ?,
            loser   = ?,
            status = 'finished',
            actualEndTime = ?
          WHERE id = ?
          `,
          [winner1, winner2, winner3, loser, new Date(), board.id]
        );

        console.log(
          `[Cron Job] Board ${board.id} finished | W1=${winner1}, W2=${winner2}, W3=${winner3}, L=${loser}`
        );
      } else {
        // Winners already exist, just finalize
        await connection.execute(
          `
          UPDATE boards
          SET
            status = 'finished',
            actualEndTime = ?
          WHERE id = ?
          `,
          [new Date(), board.id]
        );

        console.log(
          `[Cron Job] Board ${board.id} marked finished (winners already set)`
        );
      }
    }

    await connection.commit();
    console.log(
      `[Cron Job] Successfully processed ${expiredBoards.length} board(s)`
    );
  } catch (error) {
    if (connection) await connection.rollback();
    console.error("[Cron Job] Error checking expired boards:", error);
  } finally {
    if (connection) connection.release();
  }
};

/**
 * Starts the expired boards cron.
 * Runs daily at 12:00 AM IST.
 */
export const startExpiredBoardsCron = () => {
  console.log("[Cron Job] Starting expired boards cron");
  console.log("[Cron Job] Schedule: Daily at 12:00 AM IST");

  cron.schedule(
    "0 0 * * *", // Midnight IST
    async () => {
       console.log(`[Cron Job] Scheduled run triggered at ${new Date().toISOString()}`);
      await checkExpiredBoards();
    },
    {
      timezone: "Asia/Kolkata", // explicit & self-documenting
    }
  );

  // Safety run on startup (covers downtime cases)
  checkExpiredBoards();
};


////////////////////////////////////////////////////////////////
// /**
//  * Check and finish expired boards based on endTime
//  * Runs daily at 12:00 AM IST
//  */
// export const checkExpiredBoards = async () => {
//   const connection = await db.getConnection();
//   try {
//     console.log(`[Cron Job] Checking expired boards at ${formatISTDateTimeForSQL()}`);

//     // Get current IST date (start of day)
//     // getISTDateTime() returns a Date object where UTC methods represent IST time
//     const now = getISTDateTime();
//     const todayStart = new Date(now);
//     todayStart.setUTCHours(0, 0, 0, 0);
//     const todayStartIST = formatISTDateTimeForSQL(todayStart);
    
//     // Also get just the date part for comparison
//     const todayDateIST = formatISTDateForSQL(todayStart);

//     // Find boards where endTime has passed and status is not 'finished'
//     // Logic: 
//     // - If endTime is "2025-12-24 23:59:59", the board should expire on 2025-12-25 (not be active on 25th)
//     // - If endTime is "2025-12-25 00:00:00", the board should expire on 2025-12-25 (not be active on 25th)
//     // We check: DATE(endTime) < CURDATE() OR endTime <= NOW()
//     // This ensures:
//     //   - "2025-12-24 23:59:59" expires when current date is 2025-12-25 or later (DATE comparison)
//     //   - "2025-12-25 00:00:00" expires when current time >= 00:00:00 on 2025-12-25 (datetime comparison)
//     // endTime is stored in IST, and we compare with current IST datetime
//     const currentIST = formatISTDateTimeForSQL();
//     const [expiredBoards] = await connection.execute(
//       `SELECT id, player1, player2, player3, player4, winner1, winner2, winner3, loser, endTime
//        FROM boards
//        WHERE endTime IS NOT NULL
//          AND (DATE(endTime) < CURDATE() OR endTime <= ?)
//          AND status != 'finished'`,
//       [currentIST]  // Use current IST datetime
//     );

//     if (expiredBoards.length === 0) {
//       console.log(`[Cron Job] No expired boards found`);
//       return;
//     }

//     console.log(`[Cron Job] Found ${expiredBoards.length} expired board(s)`);

//     await connection.beginTransaction();

//     for (const board of expiredBoards) {
//       // Check if board already has all winners set
//       const hasAllWinners = board.winner1 && board.winner2 && board.winner3;

//       if (!hasAllWinners) {
//         // Get all players for this board
//         const players = [
//           board.player1,
//           board.player2,
//           board.player3,
//           board.player4,
//         ].filter(Boolean);

//         // Calculate total moves earned for each player on this board from moveLogs
//         const [playerMoves] = await connection.execute(
//           `SELECT 
//             ml.playerId,
//             SUM(CASE WHEN ml.actualMoves > 0 THEN ml.actualMoves ELSE 0 END) AS totalMoves
//            FROM moveLogs ml
//            WHERE ml.boardId = ?
//              AND ml.actualMoves IS NOT NULL
//            GROUP BY ml.playerId
//            ORDER BY totalMoves DESC`,
//           [board.id]
//         );

//         // Create a map of playerId to moves
//         const movesMap = new Map();
//         for (const pm of playerMoves) {
//           movesMap.set(pm.playerId, Number(pm.totalMoves) || 0);
//         }

//         // Ensure all players are in the map (with 0 moves if no moves logged)
//         for (const playerId of players) {
//           if (!movesMap.has(playerId)) {
//             movesMap.set(playerId, 0);
//           }
//         }

//         // Sort players by moves (descending)
//         const sortedPlayers = players
//           .map(playerId => ({
//             playerId,
//             moves: movesMap.get(playerId) || 0,
//           }))
//           .sort((a, b) => b.moves - a.moves);

//         // Determine winners and loser
//         let winner1 = null;
//         let winner2 = null;
//         let winner3 = null;
//         let loser = null;

//         if (sortedPlayers.length >= 1) {
//           winner1 = sortedPlayers[0].playerId;
//         }
//         if (sortedPlayers.length >= 2) {
//           winner2 = sortedPlayers[1].playerId;
//         }
//         if (sortedPlayers.length >= 3) {
//           winner3 = sortedPlayers[2].playerId;
//         }
//         if (sortedPlayers.length >= 4) {
//           loser = sortedPlayers[3].playerId;
//         } else if (sortedPlayers.length === 3) {
//           // For 3 players, the one with least moves is loser
//           loser = sortedPlayers[2].playerId;
//         } else if (sortedPlayers.length === 2) {
//           // For 2 players, the one with least moves is loser
//           loser = sortedPlayers[1].playerId;
//         }

//         // Update board with winners, loser, status, and actualEndTime
//         const actualEndTimeIST = formatISTDateTimeForSQL();
//         await connection.execute(
//           `UPDATE boards 
//            SET winner1 = ?,
//                winner2 = ?,
//                winner3 = ?,
//                loser = ?,
//                status = 'finished',
//                actualEndTime = ?
//            WHERE id = ?`,
//           [winner1, winner2, winner3, loser, actualEndTimeIST, board.id]
//         );

//         console.log(
//           `[Cron Job] Board ${board.id} finished: Winner1=${winner1}, Winner2=${winner2}, Winner3=${winner3}, Loser=${loser}, actualEndTime=${actualEndTimeIST}`
//         );
//       } else {
//         // Board already has winners, just mark as finished
//         const actualEndTimeIST = formatISTDateTimeForSQL();
//         await connection.execute(
//           `UPDATE boards 
//            SET status = 'finished',
//                actualEndTime = ?
//            WHERE id = ?`,
//           [actualEndTimeIST, board.id]
//         );

//         console.log(`[Cron Job] Board ${board.id} marked as finished (winners already set), actualEndTime=${actualEndTimeIST}`);
//       }
//     }

//     await connection.commit();
//     console.log(`[Cron Job] Successfully processed ${expiredBoards.length} expired board(s)`);
//   } catch (error) {
//     if (connection) await connection.rollback();
//     console.error("[Cron Job] Error checking expired boards:", error);
//   } finally {
//     if (connection) connection.release();
//   }
// };


// export const startExpiredBoardsCron = () => {
//   // Detect server timezone offset
//   const serverOffset = -new Date().getTimezoneOffset() / 60; // Offset in hours
//   const istOffset = 5.5; // IST is UTC+5:30
  
//   let cronExpression;
//   let scheduleDescription;
  
//   if (serverOffset === istOffset) {
//     // Server is in IST
//     cronExpression = "0 0 * * *"; // Every day at midnight IST
//     scheduleDescription = "Daily at 12:00 AM IST (server is in IST)";
//   } else {
//     // Server is in UTC or other timezone
//     if (serverOffset === 0) {
//       // Server is in UTC
//       cronExpression = "30 18 * * *"; // Every day at 18:30 UTC = 00:00 IST next day
//       scheduleDescription = "Daily at 12:00 AM IST (18:30 UTC, server is in UTC)";
//     } else {
//       // Server is in another timezone - calculate the equivalent time
//       // 12:00 AM IST = 18:30 UTC
//       // We need to convert 18:30 UTC to server's local time
//       const utcHour = 18;
//       const utcMinute = 30;
//       const serverHour = (utcHour - serverOffset + 24) % 24;
//       const serverMinute = utcMinute;
      
//       cronExpression = `${serverMinute} ${serverHour} * * *`;
//       scheduleDescription = `Daily at 12:00 AM IST (calculated for server timezone UTC${serverOffset >= 0 ? '+' : ''}${serverOffset})`;
      
//       console.warn(`[Cron Job] Server timezone is UTC${serverOffset >= 0 ? '+' : ''}${serverOffset}, not IST or UTC.`);
//       console.warn(`[Cron Job] Cron expression adjusted to: ${cronExpression}`);
//     }
//   }
  
//   console.log("[Cron Job] Starting expired boards checker");
//   console.log(`[Cron Job] Schedule: ${scheduleDescription}`);
//   console.log(`[Cron Job] Cron expression: ${cronExpression}`);
//   console.log(`[Cron Job] Server timezone offset: UTC${serverOffset >= 0 ? '+' : ''}${serverOffset}`);

//   cron.schedule(cronExpression, async () => {
//     console.log(`[Cron Job] Scheduled run triggered at ${formatISTDateTimeForSQL()}`);
//     await checkExpiredBoards();
//   });

//   // Run immediately on startup to check for any expired boards
//   checkExpiredBoards();
// };



///////////////////////////////////////////////////
// /**
//  * Clean up expired active player records
//  * Sets isCurrentlyActive to NULL for records where endTime has passed
//  * This should be called periodically to ensure data consistency
//  */
// export const cleanupExpiredActivePlayers = async () => {
//   const connection = await db.getConnection();
//   try {
//     const currentTimeIST = formatISTDateTimeForSQL();
    
//     // Update all records where endTime has passed and isCurrentlyActive is still 1
//     const [result] = await connection.execute(
//       `UPDATE activePlayers 
//        SET isCurrentlyActive = NULL, updatedAt = NOW()
//        WHERE isCurrentlyActive = 1
//          AND endTime IS NOT NULL
//          AND endTime <= ?`,
//       [currentTimeIST]
//     );

//     const affectedRows = result.affectedRows || 0;
    
//     if (affectedRows > 0) {
//       console.log(`[Cleanup] Updated ${affectedRows} expired active player record(s) at ${currentTimeIST}`);
//     }
    
//     return { success: true, updatedCount: affectedRows };
//   } catch (error) {
//     console.error("[Cleanup] Error cleaning up expired active players:", error);
//     return { success: false, error: error.message };
//   } finally {
//     if (connection) connection.release();
//   }
// };

// /**
//  * Start the cron job to cleanup expired active players
//  * Runs every hour to ensure expired records are updated promptly
//  */
// export const startExpiredActivePlayersCron = () => {
//   console.log("[Cron Job] Starting expired active players cleanup");
//   console.log("[Cron Job] Schedule: Every hour");
//   console.log("[Cron Job] Cron expression: 0 * * * *");

//   // Run every hour
//   cron.schedule("0 * * * *", async () => {
//     console.log(`[Cron Job] Cleaning up expired active players at ${formatISTDateTimeForSQL()}`);
//     await cleanupExpiredActivePlayers();
//   });

//   // Also run immediately on startup to clean up any stale records
//   cleanupExpiredActivePlayers();
// };

