import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { FaChevronDown, FaCalendarAlt } from "react-icons/fa";

const Notification = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  ); // ✅ NEW: Format YYYY-MM-DD
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false); // ✅ NEW

  // ✅ Safely read & parse once
  const { boardId, playerId } = useMemo(() => {
    try {
      const currentBoardRaw = localStorage.getItem("currentBoard");
      const userRaw = localStorage.getItem("user");

      const currentBoard = currentBoardRaw ? JSON.parse(currentBoardRaw) : null;
      const user = userRaw ? JSON.parse(userRaw) : null;

      return {
        boardId: currentBoard?.boardId ?? null,
        playerId: user?.id ?? null,
      };
    } catch (e) {
      console.error("Error parsing localStorage for notification:", e);
      return { boardId: null, playerId: null };
    }
  }, []);

  useEffect(() => {
    if (!boardId || !playerId) {
      setLoading(false);
      return;
    }
    fetchNotifications(boardId, playerId);
  }, [boardId, playerId]);

  const fetchNotifications = async (boardId, playerId) => {
    try {
      setLoading(true);
      const res = await axios.get("https://ludorx2.digilateral.com/api/notifications", {
        params: { boardId, playerId },
      });

      if (res.data.ok) {
        setNotifications(res.data.data);
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.post(
        "https://ludorx2.digilateral.com/api/notifications/mark-all-read",
        { 
          boardId,
          playerId,
        }
      );
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error("Error marking all as read:", err);
    }
  };

  // ✅ NEW: Date picker handlers
  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  const handleResetToToday = () => {
    setSelectedDate(new Date().toISOString().split("T")[0]);
  };

  const getIcon = (type) => {
    switch (type) {
      case "dice_roll":
        return "🎲";
      case "kill":
        return "⚔️";
      case "home":
        return "🏠";
      case "winner":
        return "🏆";
      case "pawn_unlock":
        return "🔓";
      default:
        return "📢";
    }
  };

  // Type filter options
  const typeFilters = [
    { value: "all", label: "All Types", icon: "📢" },
    { value: "dice_roll", label: "Dice Rolls", icon: "🎲" },
    { value: "kill", label: "Kills", icon: "⚔️" },
    { value: "home", label: "Home", icon: "🏠" },
    { value: "winner", label: "Winners", icon: "🏆" },
  ];

  const selectedFilterLabel =
    typeFilters.find((f) => f.value === filter)?.label || "All Types";

  // ✅ NEW: Filter by selected date
  const filterByDate = (notification) => {
    const notifDate = new Date(notification.createdAt);
    const selected = new Date(selectedDate + "T00:00:00");

    const notifDateOnly = new Date(
      notifDate.getFullYear(),
      notifDate.getMonth(),
      notifDate.getDate()
    );
    const selectedDateOnly = new Date(
      selected.getFullYear(),
      selected.getMonth(),
      selected.getDate()
    );

    return notifDateOnly.getTime() === selectedDateOnly.getTime();
  };

  // Apply both type and date filters
  const filteredNotifications = notifications
    .filter((n) => (filter === "all" ? true : n.type === filter))
    .filter(filterByDate);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // ✅ Format date for display
  const formatDisplayDate = (dateStr) => {
    const date = new Date(dateStr + "T00:00:00");
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    if (dateStr === todayStr) return "Today";
    if (dateStr === yesterdayStr) return "Yesterday";

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  if (!boardId || !playerId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-500 text-center">
          <p className="text-xl font-bold mb-2">⚠️ No Board Found</p>
          <p className="text-sm">Please join a game first</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading notifications...</div>
      </div>
    );
  }

  return (
    <div
      className="max-w-4xl mx-auto p-6 min-h-screen bg-no-repeat bg-cover bg-center"
      style={{ backgroundImage: "url('/newAssets/bgMain.png')" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        {/* {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition"
          >
            Mark all as read
          </button>
        )} */}
      </div>

      {/* Filters Container */}
      <div className="flex items-center justify-between mb-2">
        {/* Type Filter Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowFilterDropdown(!showFilterDropdown)}
            className="flex items-center gap-2 px-2 py-1 bg-gradient-to-br from-[#1c3a82] to-[#000078] text-white rounded-lg text-sm transition font-medium whitespace-nowrap"
          >
            <span>{selectedFilterLabel}</span>
            <FaChevronDown
              className={`transition-transform ${
                showFilterDropdown ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Dropdown Menu */}
          {showFilterDropdown && (
            <div className="absolute left-0 mt-2 w-48 bg-gradient-to-br from-[#1c3a82] to-[#000078] rounded-lg shadow-lg border border-gray-200 z-50">
              {typeFilters.map((typeOption) => (
                <button
                  key={typeOption.value}
                  onClick={() => {
                    setFilter(typeOption.value);
                    setShowFilterDropdown(false);
                  }}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-100 transition flex items-center gap-3 ${
                    filter === typeOption.value
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-white"
                  } ${
                    typeOption.value === typeFilters[0].value
                      ? "rounded-t-lg"
                      : ""
                  } ${
                    typeOption.value ===
                    typeFilters[typeFilters.length - 1].value
                      ? "rounded-b-lg"
                      : ""
                  }`}
                >
                  <span className="text-xl">{typeOption.icon}</span>
                  <span>{typeOption.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ✅ NEW: Date Picker Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
            className="flex items-center gap-2 px-3 py-1 bg-gradient-to-br from-[#1c3a82] to-[#000078] text-white rounded-lg text-sm transition font-medium whitespace-nowrap"
          >
            <FaCalendarAlt />
            <span>{formatDisplayDate(selectedDate)}</span>
            <FaChevronDown
              className={`transition-transform ${
                isDatePickerOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Date Picker Dropdown */}
          {isDatePickerOpen && (
            <div className="absolute right-0 top-full z-20 mt-2 w-60 rounded-xl  bg-[#1c3a82] p-3 text-[11px] text-white shadow-lg">
              <label className="text-[10px] font-semibold uppercase tracking-wide text-white">
                Pick A Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                className="mt-1 w-full rounded-lg border border-slate-500 px-2 py-1 text-[12px] text-white outline-none focus:border-green-500"
              />
              <button
                type="button"
                onClick={() => {
                  handleResetToToday();
                  setIsDatePickerOpen(false);
                }}
                className="mt-2 w-full rounded-full border border-slate-500 bg-green-500/5 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-green-500/10"
              >
                Reset To Today
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="text-center text-gray-500 py-12">
            No notifications for {formatDisplayDate(selectedDate)}
          </div>
        ) : (
          filteredNotifications.map((notification) => (
            <div
              key={notification.id}
              className={`p-2 rounded-[20px] transition border-blue-500 bg-gradient-to-br from-[#5368de] to-[#4ca39c]`}
            >
              <div className="flex items-start gap-2">
                <span className="text-sm">{getIcon(notification.type)}</span>
                <div className="flex-1">
                  <p className="text-white font-bold text-sm">
                    {notification.message}
                  </p>
                  <div className="flex items-center gap-3 mt-0 text-xs text-gray-500">
                    {/* <span className="font-semibold text-blue-600">
                      {notification.teamName}
                    </span> */}
                    {/* <span>•</span> */}
                    {/* <span>
                      {new Date(notification.createdAt).toLocaleString()}
                    </span> */}
                  </div>
                </div>
                {/* {!notification.isRead && (
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                )} */}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notification;
