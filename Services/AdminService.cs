using Microsoft.EntityFrameworkCore;
using OrderManagementApi.Data;
using OrderManagementApi.Dtos;

namespace OrderManagementApi.Services;

public interface IAdminService
{
    Task<DashboardSummaryDto?> GetCompanySummaryAsync(int companyId);
    Task<GlobalStatsDto> GetGlobalStatsAsync();
}

public class GlobalStatsDto
{
    public int TotalOrders { get; set; }
    public int OpenOrders { get; set; }
    public int ClosedOrders { get; set; }
    public int ActiveCompanies { get; set; }
    public int ActiveUsers { get; set; }
}

public class AdminService : IAdminService
{
    private readonly ApplicationDbContext _context;

    private static readonly string[] MonthNames =
    [
        "", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    public AdminService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardSummaryDto?> GetCompanySummaryAsync(int companyId)
    {
        var company = await _context.Companies.FindAsync(companyId);
        if (company == null)
        {
            return null;
        }

        var dbHistory = await _context.OrderItems
            .Where(oi => oi.Order.CompanyId == companyId)
            .GroupBy(oi => new { Year = oi.Order.CreatedAt.Year, Month = oi.Order.CreatedAt.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Volume = g.Sum(oi => oi.Quantity) })
            .ToListAsync();

        var monthlyVolumeHistory = dbHistory
            .Select(x => new MonthYearOrderVolumeDto
            {
                Year = x.Year,
                Month = x.Month,
                MonthName = x.Month >= 1 && x.Month <= 12 ? MonthNames[x.Month] : string.Empty,
                TotalVolume = x.Volume
            })
            .OrderByDescending(x => x.Year)
            .ThenByDescending(x => x.Month)
            .ToList();

        var topProducts = await _context.OrderItems
            .Where(oi => oi.Order.CompanyId == companyId)
            .GroupBy(oi => new { oi.ProductId, oi.Product.Code, oi.Product.Name })
            .Select(g => new ProductOrderCountDto
            {
                ProductId = g.Key.ProductId,
                ProductCode = g.Key.Code,
                ProductName = g.Key.Name,
                TotalQuantityOrdered = g.Sum(oi => oi.Quantity)
            })
            .OrderByDescending(x => x.TotalQuantityOrdered)
            .Take(10)
            .ToListAsync();

        return new DashboardSummaryDto
        {
            CompanyId = companyId,
            CompanyName = company.Name,
            MonthlyVolumeHistory = monthlyVolumeHistory,
            TopProducts = topProducts
        };
    }

    public async Task<GlobalStatsDto> GetGlobalStatsAsync()
    {
        var cutoffDate = DateTime.UtcNow.AddDays(-5);

        var totalOrders = await _context.Orders.CountAsync();
        var openOrders = await _context.Orders
            .CountAsync(o => o.CreatedAt >= cutoffDate);
        var activeCompanies = await _context.Companies.CountAsync(c => c.IsActive);
        var activeUsers = await _context.Users.CountAsync(u => u.IsActive);

        return new GlobalStatsDto
        {
            TotalOrders = totalOrders,
            OpenOrders = openOrders,
            ClosedOrders = totalOrders - openOrders,
            ActiveCompanies = activeCompanies,
            ActiveUsers = activeUsers
        };
    }
}
