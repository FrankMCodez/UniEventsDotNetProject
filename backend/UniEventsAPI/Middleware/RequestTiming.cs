namespace UniEventsAPI.Middleware;

// F2 - collects the time spent in the database during one request (filled by DbTimingInterceptor).
public sealed class RequestTiming
{
    public const string ItemKey = "UniEvents.RequestTiming";
    public double DatabaseMs { get; set; }
    public int DatabaseCalls { get; set; }
}