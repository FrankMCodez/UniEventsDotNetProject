using System.ComponentModel.DataAnnotations;
using UniEventsAPI.Models;

namespace UniEventsAPI.Tests;

// Mihigo (Saturday) - EventRequest data-annotation validation rules checked by ASP.NET Core model validation.
public class EventRequestTests
{
    private static EventRequest Valid() => new()
    {
        Title = "Coding Night",
        Description = "Bring a laptop.",
        EventDate = new DateOnly(2027, 12, 12),
        StartTime = new TimeOnly(18, 0),
        Venue = "IT Lab 2",
        Capacity = 40,
        CategoryId = 1,
        RegistrationMode = RegistrationModes.Open
    };

    private static List<ValidationResult> Validate(EventRequest request)
    {
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(request, new ValidationContext(request), results, validateAllProperties: true);
        return results;
    }

    [Fact]
    public void Valid_event_request_passes_all_validation_rules()
    {
        Assert.Empty(Validate(Valid()));
    }

    [Theory]
    [InlineData("Open")]
    [InlineData("Approval")]
    public void Open_and_Approval_registration_modes_are_accepted(string mode)
    {
        var request = Valid();
        request.RegistrationMode = mode;
        Assert.DoesNotContain(Validate(request), r => r.MemberNames.Contains(nameof(EventRequest.RegistrationMode)));
    }

    [Theory]
    [InlineData("open")]
    [InlineData("FirstCome")]
    [InlineData("")]
    public void Invalid_registration_modes_are_refused(string mode)
    {
        var request = Valid();
        request.RegistrationMode = mode;
        Assert.Contains(Validate(request), r => r.MemberNames.Contains(nameof(EventRequest.RegistrationMode)));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void Capacity_below_one_is_refused(int capacity)
    {
        var request = Valid();
        request.Capacity = capacity;
        Assert.Contains(Validate(request), r => r.MemberNames.Contains(nameof(EventRequest.Capacity)));
    }

    [Fact]
    public void Capacity_of_one_is_accepted()
    {
        var request = Valid();
        request.Capacity = 1;
        Assert.DoesNotContain(Validate(request), r => r.MemberNames.Contains(nameof(EventRequest.Capacity)));
    }

    [Fact]
    public void CategoryId_below_one_is_refused()
    {
        var request = Valid();
        request.CategoryId = 0;
        Assert.Contains(Validate(request), r => r.MemberNames.Contains(nameof(EventRequest.CategoryId)));
    }

    [Fact]
    public void Missing_required_fields_are_refused()
    {
        var request = new EventRequest();
        var results = Validate(request);
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(EventRequest.Title)));
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(EventRequest.Description)));
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(EventRequest.EventDate)));
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(EventRequest.StartTime)));
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(EventRequest.Venue)));
    }

    [Fact]
    public void Overlength_title_and_venue_are_refused()
    {
        var request = Valid();
        request.Title = new string('A', 151);
        request.Venue = new string('B', 151);
        var results = Validate(request);
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(EventRequest.Title)));
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(EventRequest.Venue)));
    }
}
