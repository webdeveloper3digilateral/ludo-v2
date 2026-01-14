import { useMemo, useState, useEffect, useRef } from "react";
import { TurnClock } from "./TurnClock";
 
const BaseArea = ({ diceValue, pawnsGroupedByPlayer, position, color, onPawnClick, activePlayers, turnState, turnSecondsLeft, isViewOnly, onJoinAsActive, socket, boardId }) => {
  const myId = useMemo(() => {
    try {
      const c =
        typeof globalThis.window !== "undefined"
          ? globalThis.localStorage.getItem("user")
          : null;
      const parsed = c ? JSON.parse(c) : {};
      if (!parsed) return null;
      return parsed.role === "FLM" ? parsed.id : parsed.flmId;
    } catch {
      return null;
    }
  }, []);
 
  const bgClasses = {
    bottomLeft: "bg-linear-to-r from-[#65a8df] to-[#4675b8]",
    topLeft: "bg-linear-to-r from-[#a32430] to-[#d33b2e]",
    topRight: "bg-linear-to-r from-[#39673d] to-[#6fb353]",
    bottomRight: "bg-linear-to-r from-[#efc531] to-[#fff350]",
  };
 
  const ringBorderColor = {
    bottomLeft: "border-blue-600",
    topLeft: "border-red-600",
    topRight: "border-green-400",
    bottomRight: "border-yellow-600",
  };
 
  const playerEntry = useMemo(() => {
    if (!pawnsGroupedByPlayer || typeof pawnsGroupedByPlayer !== "object") return null;
    for (const [pid, info] of Object.entries(pawnsGroupedByPlayer)) {
      if ((info.color || "").toLowerCase() === (color || "").toLowerCase()) {
        return { playerId: pid, info };
      }
    }
    return null;
  }, [pawnsGroupedByPlayer, color]);
 
  const pawnsForPlayer = playerEntry?.info?.pawns ?? [];
  const colorPawnIds = pawnsForPlayer.map(p => p.id);
 
  const myPawnIds = (pawnsGroupedByPlayer && pawnsGroupedByPlayer[myId]?.pawns?.map(p => p.id)) || [];
  const activePlayer = activePlayers.find((player) => player.color === color);
  const isActive = myPawnIds.some(id => colorPawnIds.includes(id));
  const [showJoinDropdown, setShowJoinDropdown] = useState(false);
  const isAwaitingPlayer = activePlayer?.isAwaiting === true;
  const dropdownRef = useRef(null);
  const modalRef = useRef(null);
 
  const handleJoinClick = () => {
    if (onJoinAsActive) {
      onJoinAsActive();
    }
    setShowJoinDropdown(false);
  };
 
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && modalRef.current.contains(event.target)) {
        return;
      }
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowJoinDropdown(false);
      }
    };
 
    if (showJoinDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }
 
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showJoinDropdown]);
 
// In BaseArea component, after line 92:
const slots = Array.from({ length: 4 }, (_, idx) => {
  const pawn = pawnsForPlayer[idx];
  if (!pawn) return false;
  
  const isBase = pawn.type === "base" || String(pawn.currentPosition) === "0";
  
  console.log('🏠 BaseArea pawn check:', {
    idx,
    pawnId: pawn.id,
    type: pawn.type,
    currentPosition: pawn.currentPosition,
    isBase
  });
  
  return isBase;
});

// ✅ ADD THIS DEBUG LOGGING:
console.log('🔍 BaseArea showHints calculation:', {
  color,
  position,
  isViewOnly,
  diceValue,
  'slots.some(Boolean)': slots.some(Boolean),
  isActive,
  myId,
  myPawnIds,
  colorPawnIds,
  pawnsForPlayer: pawnsForPlayer.map(p => ({id: p.id, type: p.type, currentPosition: p.currentPosition})),
  activePlayers,
  showHints: !isViewOnly && diceValue === 6 && slots.some(Boolean) && isActive
});

 
  const showHints = !isViewOnly && diceValue === 6 && slots.some(Boolean) && isActive;
 
  const renderJoinModal = () => {
    if (!showJoinDropdown || !isAwaitingPlayer) return null;
   
    return (
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm"
        onClick={() => setShowJoinDropdown(false)}
      >
        <div
          ref={modalRef}
        className="bg-gradient-to-r from-[#1c3a82] to-[#000078] rounded-2xl shadow-2xl p-6 max-w-xs w-11/12 mx-4 animate-scale-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-center mb-4">
            <div className="w-16 h-16 mx-auto mb-3 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-3xl">🎲</span>
            </div>
            <h3 className="text-lg font-bold text-white">Join Game</h3>
            <p className="text-sm text-white mt-1">Click below to join as the active player</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowJoinDropdown(false)}
              className="flex-1 px-4 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleJoinClick}
              className="flex-[1.5] px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold rounded-lg shadow-lg transform hover:scale-105 transition-all"
            >
              Join
            </button>
          </div>
        </div>
      </div>
    );
  };
 
  const renderPlayerDetails = () => {
    const playerNameDisplay = (
      <div className="relative" ref={dropdownRef}>
        {isAwaitingPlayer ? (
          <div className="relative">
            <button
              onClick={() => setShowJoinDropdown(!showJoinDropdown)}
              className="flex items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <img
                src="/gameAssets/pawn-white.png"
                alt="white-pawn"
                className="w-1.5 h-auto"
              />
              <span className="text-[8.5px] -mb-1">{activePlayer?.name}</span>
              <span className="text-[8px]">▼</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <img
              src="/gameAssets/pawn-white.png"
              alt="white-pawn"
              className="w-1.5 h-auto"
            />
            <span className="text-[8.5px] -mb-1">{activePlayer?.name || "Unknown"}</span>
          </div>
        )}
      </div>
    );
 
    if (position === "topLeft") {
      return (
        <div className="absolute top-1 left-1 text-white flex items-start justify-between w-full pr-2">
          {playerNameDisplay}
          <TurnClock
            secondsLeft={turnSecondsLeft}
            totalSeconds={30}
            isVisible={turnState.mode === "turn" && turnState.currentTurnPlayerId === playerEntry.playerId}
          />
        </div>
      );
    }
 
    if (position === "topRight") {
      return (
        <div className="absolute top-1 right-1 text-white flex flex-row-reverse items-start justify-between w-full pl-2">
          <div className="relative flex flex-row-reverse items-center gap-1" ref={dropdownRef}>
            {isAwaitingPlayer ? (
              <button
                onClick={() => setShowJoinDropdown(!showJoinDropdown)}
                className="flex flex-row-reverse items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity"
              >
                <img
                  src="/gameAssets/pawn-white.png"
                  alt="white-pawn"
                  className="w-1.5 h-auto"
                />
                <span className="text-[8.5px] -mb-1">{activePlayer?.name}</span>
                <span className="text-[8px]">▼</span>
              </button>
            ) : (
              <>
                <span className="text-[8.5px] -mb-1">{activePlayer?.name || "Unknown"}</span>
                <img
                  src="/gameAssets/pawn-white.png"
                  alt="white-pawn"
                  className="w-1.5 h-auto"
                />
              </>
            )}
          </div>
          <TurnClock
            secondsLeft={turnSecondsLeft}
            totalSeconds={30}
            isVisible={turnState.mode === "turn" && turnState.currentTurnPlayerId === playerEntry.playerId}
          />
        </div>
      );
    }
 
    if (position === "bottomLeft") {
      return (
        <div className="absolute bottom-1 left-1 text-white flex items-end justify-between w-full pr-2">
          {playerNameDisplay}
          <TurnClock
            secondsLeft={turnSecondsLeft}
            totalSeconds={30}
            isVisible={turnState.mode === "turn" && turnState.currentTurnPlayerId === playerEntry.playerId}
          />
        </div>
      );
    }
 
    if (position === "bottomRight") {
      return (
        <div className="absolute bottom-1 right-1 text-white flex flex-row-reverse items-end justify-between w-full pl-2">
          <div className="flex flex-row-reverse items-center gap-1">
            {isAwaitingPlayer ? (
              <button
                onClick={() => setShowJoinDropdown(!showJoinDropdown)}
                className="flex flex-row-reverse items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity"
              >
                <img
                  src="/gameAssets/pawn-white.png"
                  alt="white-pawn"
                  className="w-1.5 h-auto"
                />
                <span className="text-[8.5px] -mb-1">{activePlayer?.name}</span>
                <span className="text-[8px]">▼</span>
              </button>
            ) : (
              <>
                <span className="text-[8.5px] -mb-1">{activePlayer?.name || "Unknown"}</span>
                <img
                  src="/gameAssets/pawn-white.png"
                  alt="white-pawn"
                  className="w-1.5 h-auto"
                />
              </>
            )}
          </div>
          <TurnClock
            secondsLeft={turnSecondsLeft}
            totalSeconds={30}
            isVisible={turnState.mode === "turn" && turnState.currentTurnPlayerId === playerEntry.playerId}
          />
        </div>
      );
    }
 
    return null;
  };
 
  const isMyTurn = turnState.currentTurnPlayerId === playerEntry.playerId;
 
  return (
    <div
      className={`
        ${bgClasses[position]}
        px-4 py-4 relative
        ${isMyTurn ? "blink-turn" : ""}
      `}
    >
      {renderJoinModal()}
      {renderPlayerDetails()}
      <div
        className={`
          aspect-square h-full rounded-full
          grid grid-cols-2 grid-rows-2
          place-items-center gap-4 p-4 bg-white
        `}
      >
        {Array.from({ length: 4 }).map((_, idx) => {
          const hasPawn = !!slots[idx];
          const pawnId = pawnsForPlayer[idx]?.id ?? null;
 
          return (
            <PawnPlaceholder
              key={idx}
              color={color}
              position={position}
              hasPawn={hasPawn}
               pawnId={pawnId}  // ✅ Pass pawnId as prop
              onPawnClick={onPawnClick}  // ✅ Pass the handler directly, not wrapped
              // onPawnClick={() => onPawnClick(pawnId)}
              hint={showHints && hasPawn}
              ringClass={ringBorderColor[position]}
            />
          );
        })}
      </div>
    </div>
  );
};
 
export default BaseArea;
 
const PawnPlaceholder = ({ hasPawn, position, onPawnClick, hint, ringClass, pawnId }) => {
  const placeholderColors = {
    bottomLeft: "bg-linear-to-r from-[#65a8df] to-[#4675b8]",
    topLeft: "bg-linear-to-r from-[#a32430] to-[#d33b2e]",
    topRight: "bg-linear-to-r from-[#39673d] to-[#6fb353]",
    bottomRight: "bg-linear-to-r from-[#efc531] to-[#fff350]",
  };

  const pawnColors = {
    bottomLeft: "blue",
    topLeft: "red",
    topRight: "green",
    bottomRight: "yellow",
  };

  return (
    <div className="relative">
      <button
        type="button"
        disabled={!hasPawn}  // ✅ CHANGED: Only disable if no pawn exists
        onClick={() => {
          console.log('🏠 BASE PAWN CLICKED!', {
            pawnId,
            hasPawn,
            hint,
            disabled: !hasPawn
          });
          if (hint && hasPawn) {  // ✅ ADDED: Only call onPawnClick if hint is true
            onPawnClick(pawnId);
          }
        }}
        className={`relative w-7 h-7 flex items-center justify-center aspect-square rotate-45 border-2 border-white ${placeholderColors[position]} shadow-xl
          ${hint ? "cursor-pointer" : hasPawn ? "cursor-default" : "cursor-not-allowed"} overflow-visible`}  // ✅ CHANGED: Better cursor states
        aria-label="Unlock pawn"
      >
        {hint ? (
          <span
            className={`pointer-events-none absolute inset-1 rounded-full border-2 border-gray-50 border-dashed ${ringClass} spin-ring`}
          />
        ) : hasPawn && (
          <span className="pointer-events-none absolute inset-1 rounded-full border border-gray-400" />
        )}
        {hasPawn ? (
          <img
            src={`/gameAssets/pawn-${pawnColors[position]}.png`}
            alt="pawn"
            className="
              absolute inset-0
              w-[135%] h-auto max-w-none
              object-contain
              -top-3 -left-[13px] -rotate-45
            "
          />
        ) : (
          <div className="w-3 h-3" />
        )}
      </button>
    </div>
  );
};


 
 

// import { useMemo, useState, useEffect, useRef } from "react";
// import { TurnClock } from "./TurnClock";

// const BaseArea = ({
//   diceValue,
//   pawnsGroupedByPlayer,
//   position,
//   color,
//   onPawnClick,
//   activePlayers,
//   turnState,
//   turnSecondsLeft,
//   isViewOnly,
//   onJoinAsActive,
// }) => {
//   const myId = useMemo(() => {
//     try {
//       const c =
//         typeof globalThis.window !== "undefined"
//           ? globalThis.localStorage.getItem("user")
//           : null;
//       const parsed = c ? JSON.parse(c) : {};
//       if (!parsed) return null;
//       return parsed.role === "FLM" ? parsed.id : parsed.flmId;
//     } catch {
//       return null;
//     }
//   }, []);

//   const bgClasses = {
//     bottomLeft: "bg-linear-to-r from-[#65a8df] to-[#4675b8]",
//     topLeft: "bg-linear-to-r from-[#a32430] to-[#d33b2e]",
//     topRight: "bg-linear-to-r from-[#39673d] to-[#6fb353]",
//     bottomRight: "bg-linear-to-r from-[#efc531] to-[#fff350]",
//   };

//   const ringBorderColor = {
//     bottomLeft: "border-blue-600",
//     topLeft: "border-red-600",
//     topRight: "border-green-400",
//     bottomRight: "border-yellow-600",
//   };

//   // --- derive player info for this color from pawnsGroupedByPlayer ---
//   const playerEntry = useMemo(() => {
//     if (!pawnsGroupedByPlayer || typeof pawnsGroupedByPlayer !== "object")
//       return null;
//     // pawnsGroupedByPlayer: { playerId: { color, pawns: [...] } }
//     // find first player whose color matches the area color
//     for (const [pid, info] of Object.entries(pawnsGroupedByPlayer)) {
//       if ((info.color || "").toLowerCase() === (color || "").toLowerCase()) {
//         return { playerId: pid, info };
//       }
//     }
//     return null;
//   }, [pawnsGroupedByPlayer, color]);

//   const pawnsForPlayer = playerEntry?.info?.pawns ?? [];
//   const colorPawnIds = pawnsForPlayer.map((p) => p.id);

//   // My pawn ids (from pawnsGroupedByPlayer)
//   const myPawnIds =
//     (pawnsGroupedByPlayer &&
//       pawnsGroupedByPlayer[myId]?.pawns?.map((p) => p.id)) ||
//     [];
//   const activePlayer = activePlayers.find((player) => player.color === color);
//   const isActive = myPawnIds.some((id) => colorPawnIds.includes(id));
//   const [showJoinDropdown, setShowJoinDropdown] = useState(false);
//   const isAwaitingPlayer = activePlayer?.isAwaiting === true;
//   const dropdownRef = useRef(null);
//   const modalRef = useRef(null);

//   // Close dropdown when clicking outside (but not when clicking inside modal)
//   useEffect(() => {
//     const handleClickOutside = (event) => {
//       // Don't close if clicking inside the modal
//       if (modalRef.current && modalRef.current.contains(event.target)) {
//         return;
//       }
//       if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
//         setShowJoinDropdown(false);
//       }
//     };

//     if (showJoinDropdown) {
//       document.addEventListener("mousedown", handleClickOutside);
//     }

//     return () => {
//       document.removeEventListener("mousedown", handleClickOutside);
//     };
//   }, [showJoinDropdown]);

//   // Build slots: there are 4 placeholders. A slot is "hasPawn" when there's a pawn at that index
//   // and that pawn is of type 'base' or currentPosition === "0" (treat as base).
//   const slots = Array.from({ length: 4 }, (_, idx) => {
//     const pawn = pawnsForPlayer[idx];
//     if (!pawn) return false;
//     return pawn.type === "base" || String(pawn.currentPosition) === "0";
//   });

//   // In view-only mode, don't show hints (disable interactions)
//   const showHints =
//     !isViewOnly && diceValue === 6 && slots.some(Boolean) && isActive;

//   // Centered Join Modal
//   const renderJoinModal = () => {
//     if (!showJoinDropdown || !isAwaitingPlayer) return null;

//     return (
//       <div
//         className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm"
//         onClick={() => setShowJoinDropdown(false)}
//       >
//         <div
//           ref={modalRef}
//           className="bg-gradient-to-r from-[#1c3a82] to-[#000078] rounded-2xl shadow-2xl p-6 max-w-xs w-11/12 mx-4 animate-scale-in"
//           onClick={(e) => e.stopPropagation()}
//         >
//           <div className="text-center mb-4">
//             <div className="w-16 h-16 mx-auto mb-3 bg-blue-100 rounded-full flex items-center justify-center">
//               <span className="text-3xl">🎲</span>
//             </div>
//             <h3 className="text-lg font-bold text-white">Join Game</h3>
//             <p className="text-sm text-white mt-1">
//               Click below to join as the active player
//             </p>
//           </div>
//           <div className="flex gap-3">
//             <button
//               onClick={() => setShowJoinDropdown(false)}
//               className="flex-1 px-4 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors"
//             >
//               Cancel
//             </button>
//             <button
//               onClick={() => {
//                 if (onJoinAsActive) {
//                   onJoinAsActive();
//                 }
//                 setShowJoinDropdown(false);
//               }}
//               className="flex-[1.5] px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold rounded-lg shadow-lg transform hover:scale-105 transition-all"
//             >
//               Join
//             </button>
//           </div>
//         </div>
//       </div>
//     );
//   };

//   const renderPlayerDetails = () => {
//     const playerNameDisplay = (
//       <div className="relative" ref={dropdownRef}>
//         {isAwaitingPlayer ? (
//           <div className="relative">
//             <button
//               onClick={() => setShowJoinDropdown(!showJoinDropdown)}
//               className="flex items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity"
//             >
//               <img
//                 src="/gameAssets/pawn-white.png"
//                 alt="white-pawn"
//                 className="w-1.5 h-auto"
//               />
//               <span className="text-[8.5px] -mb-1">{activePlayer?.name}</span>
//               <span className="text-[8px]">▼</span>
//             </button>
//           </div>
//         ) : (
//           <div className="flex items-center gap-1">
//             <img
//               src="/gameAssets/pawn-white.png"
//               alt="white-pawn"
//               className="w-1.5 h-auto"
//             />
//             <span className="text-[8.5px] -mb-1">
//               {activePlayer?.name || "Unknown"}
//             </span>
//           </div>
//         )}
//       </div>
//     );

//     if (position === "topLeft") {
//       return (
//         <div className="absolute top-1 left-1 text-white flex items-start justify-between w-full pr-2">
//           {playerNameDisplay}
//           <TurnClock
//             secondsLeft={turnSecondsLeft}
//             totalSeconds={30}
//             isVisible={
//               turnState.mode === "turn" &&
//               turnState.currentTurnPlayerId === playerEntry.playerId
//             }
//           />
//         </div>
//       );
//     }

//     if (position === "topRight") {
//       return (
//         <div className="absolute top-1 right-1 text-white flex flex-row-reverse items-start justify-between w-full pl-2">
//           <div
//             className="relative flex flex-row-reverse items-center gap-1"
//             ref={dropdownRef}
//           >
//             {isAwaitingPlayer ? (
//               <button
//                 onClick={() => setShowJoinDropdown(!showJoinDropdown)}
//                 className="flex flex-row-reverse items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity"
//               >
//                 <img
//                   src="/gameAssets/pawn-white.png"
//                   alt="white-pawn"
//                   className="w-1.5 h-auto"
//                 />
//                 <span className="text-[8.5px] -mb-1">{activePlayer?.name}</span>
//                 <span className="text-[8px]">▼</span>
//               </button>
//             ) : (
//               <>
//                 <span className="text-[8.5px] -mb-1">
//                   {activePlayer?.name || "Unknown"}
//                 </span>
//                 <img
//                   src="/gameAssets/pawn-white.png"
//                   alt="white-pawn"
//                   className="w-1.5 h-auto"
//                 />
//               </>
//             )}
//           </div>
//           <TurnClock
//             secondsLeft={turnSecondsLeft}
//             totalSeconds={30}
//             isVisible={
//               turnState.mode === "turn" &&
//               turnState.currentTurnPlayerId === playerEntry.playerId
//             }
//           />
//         </div>
//       );
//     }

//     if (position === "bottomLeft") {
//       return (
//         <div className="absolute bottom-1 left-1 text-white flex items-end justify-between w-full pr-2">
//           {playerNameDisplay}
//           <TurnClock
//             secondsLeft={turnSecondsLeft}
//             totalSeconds={30}
//             isVisible={
//               turnState.mode === "turn" &&
//               turnState.currentTurnPlayerId === playerEntry.playerId
//             }
//           />
//         </div>
//       );
//     }

//     if (position === "bottomRight") {
//       return (
//         <div className="absolute bottom-1 right-1 text-white flex flex-row-reverse items-end justify-between w-full pl-2">
//           <div className="flex flex-row-reverse items-center gap-1">
//             {isAwaitingPlayer ? (
//               <button
//                 onClick={() => setShowJoinDropdown(!showJoinDropdown)}
//                 className="flex flex-row-reverse items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity"
//               >
//                 <img
//                   src="/gameAssets/pawn-white.png"
//                   alt="white-pawn"
//                   className="w-1.5 h-auto"
//                 />
//                 <span className="text-[8.5px] -mb-1">{activePlayer?.name}</span>
//                 <span className="text-[8px]">▼</span>
//               </button>
//             ) : (
//               <>
//                 <span className="text-[8.5px] -mb-1">
//                   {activePlayer?.name || "Unknown"}
//                 </span>
//                 <img
//                   src="/gameAssets/pawn-white.png"
//                   alt="white-pawn"
//                   className="w-1.5 h-auto"
//                 />
//               </>
//             )}
//           </div>
//           <TurnClock
//             secondsLeft={turnSecondsLeft}
//             totalSeconds={30}
//             isVisible={
//               turnState.mode === "turn" &&
//               turnState.currentTurnPlayerId === playerEntry.playerId
//             }
//           />
//         </div>
//       );
//     }

//     return null;
//   };

//   const isMyTurn = turnState.currentTurnPlayerId === playerEntry.playerId;

//   return (
//     <div
//       className={`
//         ${bgClasses[position]}
//         px-4 py-4 relative
//         ${isMyTurn ? "blink-turn" : ""}
//       `}
//     >
//       {renderJoinModal()}
//       {renderPlayerDetails()}
//       <div
//         className={`
//           aspect-square h-full rounded-full
//           grid grid-cols-2 grid-rows-2
//           place-items-center gap-4 p-4 bg-white
//         `}
//       >
//         {Array.from({ length: 4 }).map((_, idx) => {
//           const hasPawn = !!slots[idx];
//           const pawnId = pawnsForPlayer[idx]?.id ?? null;

//           return (
//             <PawnPlaceholder
//               key={idx}
//               color={color}
//               position={position}
//               hasPawn={hasPawn}
//               onPawnClick={() => onPawnClick(pawnId)}
//               hint={showHints && hasPawn}
//               ringClass={ringBorderColor[position]}
//             />
//           );
//         })}
//       </div>
//     </div>
//   );
// };

// export default BaseArea;

// const PawnPlaceholder = ({
//   hasPawn,
//   position,
//   onPawnClick,
//   hint,
//   ringClass,
// }) => {
//   const placeholderColors = {
//     bottomLeft: "bg-linear-to-r from-[#65a8df] to-[#4675b8]",
//     topLeft: "bg-linear-to-r from-[#a32430] to-[#d33b2e]",
//     topRight: "bg-linear-to-r from-[#39673d] to-[#6fb353]",
//     bottomRight: "bg-linear-to-r from-[#efc531] to-[#fff350]",
//   };

//   const pawnColors = {
//     bottomLeft: "blue",
//     topLeft: "red",
//     topRight: "green",
//     bottomRight: "yellow",
//   };

//   return (
//     <div className="relative">
//       <button
//         type="button"
//         disabled={!hasPawn || !hint}
//         onClick={onPawnClick}
//         className={`relative w-7 h-7 flex items-center justify-center aspect-square rotate-45 border-2 border-white ${
//           placeholderColors[position]
//         } shadow-xl
//           ${
//             hasPawn ? "cursor-pointer" : "cursor-not-allowed"
//           } overflow-visible`}
//         aria-label="Unlock pawn"
//       >
//         {hint ? (
//           <span
//             className={`pointer-events-none absolute inset-1 rounded-full border-2 border-gray-50 border-dashed ${ringClass} spin-ring`}
//           />
//         ) : (
//           hasPawn && (
//             <span className="pointer-events-none absolute inset-1 rounded-full border border-gray-400" />
//           )
//         )}
//         {hasPawn ? (
//           <img
//             src={`/gameAssets/pawn-${pawnColors[position]}.png`}
//             alt="pawn"
//             className="
//               absolute inset-0
//               w-[135%] h-auto max-w-none
//               object-contain
//               -top-3 -left-[13px] -rotate-45
//             "
//           />
//         ) : (
//           <div className="w-3 h-3" />
//         )}
//       </button>
//     </div>
//   );
// };
