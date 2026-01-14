CREATE TABLE `mrs` (
  `id` varchar(36) NOT NULL DEFAULT (uuid()),
  `mrId` varchar(255) NOT NULL,
  `mrName` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `hq` varchar(255) DEFAULT NULL,
  `zone` varchar(255) DEFAULT NULL,
  `teamName` varchar(255) DEFAULT NULL,
  `points` int DEFAULT '0', --earned thru upload
  `hearts` int DEFAULT '0', --earned thru upload
  `diceRollBalance` int DEFAULT '0',  --earned thru upload
  `hasAccess` tinyint(1) DEFAULT '0',
  `fromDate` datetime DEFAULT NULL,
  `toDate` datetime DEFAULT NULL,
  `status` varchar(255) DEFAULT 'Active',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `flmId` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `role` varchar(100) DEFAULT NULL,
  `region` varchar(255) DEFAULT NULL,
  `businessUnit` varchar(255) DEFAULT NULL,
  `dateOfJoining` varchar(255) DEFAULT NULL,
  `adminId` varchar(36) NOT NULL,
  `kills` int DEFAULT '0',  --after playing
  `diceRolled` int DEFAULT '0',  --dices rolled till date
  `currentDiceRollBalance` int DEFAULT '0',  --current DR balance after roling all teh dice till date
  `moves` int DEFAULT '0', --all the moves earned
  `currentMoveBalance` int DEFAULT '0',   -- current move balance after moves earned+lost
  `currentHeartBalance` int DEFAULT '0',  -- current heart balance(minus from here if used)
  PRIMARY KEY (`id`),
  UNIQUE KEY `mrId` (`mrId`),
  KEY `fk_mr_flm` (`flmId`),
  CONSTRAINT `fk_mr_flm` FOREIGN KEY (`flmId`) REFERENCES `flms` (`flmId`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci


--earlier working
-- CREATE TABLE `mrs` (
--   `id` varchar(36) NOT NULL DEFAULT (uuid()),
--   `mrId` varchar(255) NOT NULL,
--   `mrName` varchar(255) DEFAULT NULL,
--   `password` varchar(255) DEFAULT NULL,
--   `hq` varchar(255) DEFAULT NULL,
--   `zone` varchar(255) DEFAULT NULL,
--   `teamName` varchar(255) DEFAULT NULL,
--   `points` int DEFAULT '0',
--   `hearts` int DEFAULT '0',
--   `diceRollBalance` int DEFAULT '0',
--   `hasAccess` tinyint(1) DEFAULT '0',
--   `fromDate` datetime DEFAULT NULL,
--   `toDate` datetime DEFAULT NULL,
--   `status` varchar(255) DEFAULT 'Active',
--   `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
--   `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
--   `flmId` varchar(255) DEFAULT NULL,
--   `email` varchar(255) DEFAULT NULL,
--   `role` varchar(100) DEFAULT NULL,
--   `region` varchar(255) DEFAULT NULL,
--   `businessUnit` varchar(255) DEFAULT NULL,
--   `dateOfJoining` varchar(255) DEFAULT NULL,
--   `adminId` varchar(36) NOT NULL,
--   PRIMARY KEY (`id`),
--   UNIQUE KEY `mrId` (`mrId`),
--   KEY `fk_mr_flm` (`flmId`),
--   CONSTRAINT `fk_mr_flm` FOREIGN KEY (`flmId`) REFERENCES `flms` (`flmId`) ON DELETE CASCADE ON UPDATE CASCADE
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci




--never used
-- CREATE TABLE `mrs` (
--   `id` varchar(36) NOT NULL DEFAULT (uuid()),
--   `mrId` varchar(255) NOT NULL,
--   `mrName` varchar(255) DEFAULT NULL,
--   `password` varchar(255) DEFAULT NULL,
--   `hq` varchar(255) DEFAULT NULL,
--   `zone` varchar(255) DEFAULT NULL,
--   `teamName` varchar(255) DEFAULT NULL,
--   `points` int DEFAULT '0',
--   `hearts` int DEFAULT '0',
--   `kills` int DEFAULT '0' COMMENT 'Number of opponent pawns captured/killed by this MR',
--   `diceRolled` int DEFAULT '0' COMMENT 'All-time count of dice rolled by this MR',
--   `currentDiceRollBalance` int DEFAULT '0' COMMENT 'Current dice roll balance - gets decremented on roll, incremented via hearts/uploads',
--   `moves` int DEFAULT '0' COMMENT 'All-time total moves earned by this MR',
--   `currentMoveBalance` int DEFAULT '0' COMMENT 'Current move balance - gets decremented on pawn move',
--   `hasAccess` tinyint(1) DEFAULT '0',
--   `fromDate` datetime DEFAULT NULL,
--   `toDate` datetime DEFAULT NULL,
--   `status` varchar(255) DEFAULT 'Active',
--   `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
--   `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
--   `flmId` varchar(255) DEFAULT NULL,
--   `email` varchar(255) DEFAULT NULL,
--   `role` varchar(100) DEFAULT NULL,
--   `region` varchar(255) DEFAULT NULL,
--   `businessUnit` varchar(255) DEFAULT NULL,
--   `dateOfJoining` varchar(255) DEFAULT NULL,
--   `adminId` varchar(36) NOT NULL,
--   PRIMARY KEY (`id`),
--   UNIQUE KEY `mrId` (`mrId`),
--   KEY `fk_mr_flm` (`flmId`),
--   CONSTRAINT `fk_mr_flm` FOREIGN KEY (`flmId`) REFERENCES `flms` (`flmId`) ON DELETE CASCADE ON UPDATE CASCADE
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci