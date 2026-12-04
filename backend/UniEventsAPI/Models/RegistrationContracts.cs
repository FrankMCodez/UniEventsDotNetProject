namespace UniEventsAPI.Models;

// C1/C2 (Mihigo) - shapes for organizer join requests and student status per event.

// One Pending or Waitlisted student, as the organizer sees it.
public sealed record JoinRequest(int UserId, string FullName, string Email, string Status, DateTimeOffset RegisteredAt);

// The signed-in student's registration for one event (used to show a status on every card).
public sealed record MyRegistration(int EventId, string Status, bool CheckedIn);
