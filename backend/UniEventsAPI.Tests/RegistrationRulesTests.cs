using UniEventsAPI.Models;
using UniEventsAPI.Services;

namespace UniEventsAPI.Tests;

// Mihigo - C1 joining options and C2 registration statuses. Pure rules, no database needed.
public class RegistrationRulesTests
{
    [Fact]
    public void Open_event_with_free_seats_confirms_straight_away()
    {
        Assert.Equal(RegistrationStatus.Confirmed, RegistrationRules.DecideJoinStatus(RegistrationModes.Open, 10, 50));
    }

    [Fact]
    public void Approval_event_with_free_seats_makes_the_request_pending()
    {
        Assert.Equal(RegistrationStatus.Pending, RegistrationRules.DecideJoinStatus(RegistrationModes.Approval, 10, 50));
    }

    [Theory]
    [InlineData("Open")]
    [InlineData("Approval")]
    public void Full_event_puts_the_student_on_the_waitlist(string mode)
    {
        Assert.Equal(RegistrationStatus.Waitlisted, RegistrationRules.DecideJoinStatus(mode, 50, 50));
    }

    [Fact]
    public void Last_free_seat_is_still_given()
    {
        Assert.Equal(RegistrationStatus.Confirmed, RegistrationRules.DecideJoinStatus(RegistrationModes.Open, 49, 50));
    }

    [Theory]
    [InlineData("Open", "Confirmed")]
    [InlineData("Approval", "Pending")]
    public void Waitlisted_student_moves_up_to_the_right_status(string mode, string expected)
    {
        Assert.Equal(expected, RegistrationRules.PromotedStatus(mode));
    }

    [Theory]
    [InlineData("Confirmed", true)]
    [InlineData("Pending", true)]
    [InlineData("Waitlisted", false)]
    [InlineData("Cancelled", false)]
    [InlineData("Rejected", false)]
    public void Only_confirmed_and_pending_hold_a_seat(string status, bool holdsSeat)
    {
        Assert.Equal(holdsSeat, RegistrationRules.HoldsSeat(status));
    }

    [Theory]
    [InlineData("Confirmed", true)]
    [InlineData("Pending", true)]
    [InlineData("Waitlisted", true)]
    [InlineData("Cancelled", false)]
    [InlineData("Rejected", false)]
    public void Active_registrations_include_confirmed_pending_and_waitlisted(string status, bool isActive)
    {
        Assert.Equal(isActive, RegistrationRules.IsActive(status));
    }

    [Fact]
    public void Checked_in_student_cannot_leave()
    {
        Assert.False(RegistrationRules.CanLeave(RegistrationStatus.Confirmed, checkedIn: true));
        Assert.True(RegistrationRules.CanLeave(RegistrationStatus.Confirmed, checkedIn: false));
        Assert.True(RegistrationRules.CanLeave(RegistrationStatus.Pending, checkedIn: false));
        Assert.True(RegistrationRules.CanLeave(RegistrationStatus.Waitlisted, checkedIn: false));
        Assert.False(RegistrationRules.CanLeave(RegistrationStatus.Cancelled, checkedIn: false));
        Assert.False(RegistrationRules.CanLeave(RegistrationStatus.Rejected, checkedIn: false));
    }

    [Theory]
    [InlineData("Confirmed", "confirmed")]
    [InlineData("Pending", "confirm")]
    [InlineData("Waitlisted", "waitlist")]
    public void JoinMessage_returns_clear_feedback_for_each_outcome(string status, string expectedWord)
    {
        Assert.Contains(expectedWord, RegistrationRules.JoinMessage(status), StringComparison.OrdinalIgnoreCase);
    }
}
