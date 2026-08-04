namespace OrderManagementApi.Dtos;

public class DashboardSummaryDto
{
    public int CompanyId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public List<MonthYearOrderCountDto> OrdersHistory { get; set; } = new();
    public List<ProductOrderCountDto> TopProducts { get; set; } = new();
}

public class MonthYearOrderCountDto
{
    public int Year { get; set; }
    public int Month { get; set; }
    public string MonthName { get; set; } = string.Empty;
    public int OrderCount { get; set; }
}

public class ProductOrderCountDto
{
    public int ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public decimal TotalQuantityOrdered { get; set; }
}
