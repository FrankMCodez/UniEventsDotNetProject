namespace UniEventsAPI.Models;

// F1 (Uwera) - one page of a long list: { items, total, page, pageSize }.
// total is the number of rows in the whole list, so the screen can show "Page 2 of 5".
public sealed record PagedResult<T>(List<T> Items, int Total, int Page, int PageSize)
{
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling(Total / (double)PageSize);
}