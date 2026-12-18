export function normalizeGolfAddOnIds(addOnIds, availableAddOns) {
  const supportedIds = new Set(availableAddOns.map((addOn) => addOn.id));

  return [...new Set(addOnIds)].filter((id) => supportedIds.has(id));
}

export function validateGolfReservation(
  { courseId, players },
  courses,
  bookingRules
) {
  const courseExists = courses.some((course) => course.id === courseId);

  if (!courseExists) {
    return {
      isValid: false,
      error: "Please select a valid golf course.",
    };
  }

  const playerCount = Number(players);

  if (
    !Number.isInteger(playerCount) ||
    playerCount < bookingRules.minPlayersPerBooking ||
    playerCount > bookingRules.maxPlayersPerBooking
  ) {
    return {
      isValid: false,
      error: `Golf reservations allow ${bookingRules.minPlayersPerBooking}–${bookingRules.maxPlayersPerBooking} players per booking.`,
    };
  }

  return {
    isValid: true,
    value: {
      courseId,
      players: playerCount,
    },
  };
}
