using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrderManagementApi.Data;
using OrderManagementApi.Dtos;

namespace OrderManagementApi.Controllers;

[Authorize(Roles = "admin")]
[ApiController]
[Route("api/[controller]")]
public class AdminController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet("summary/{companyId}")]
    public async Task<IActionResult> GetSummary(int companyId)
    {
        var company = await _context.Companies.FindAsync(companyId);
        if (company == null)
        {
            return NotFound(new { message = "Empresa no encontrada." });
        }

        var dbHistory = await _context.Orders
            .Where(o => o.CompanyId == companyId)
            .GroupBy(o => new { Year = o.CreatedAt.Year, Month = o.CreatedAt.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
            .ToListAsync();

        var monthNames = new[] {
            "", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
            "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
        };

        var ordersHistory = dbHistory
            .Select(x => new MonthYearOrderCountDto
            {
                Year = x.Year,
                Month = x.Month,
                MonthName = x.Month >= 1 && x.Month <= 12 ? monthNames[x.Month] : "",
                OrderCount = x.Count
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

        return Ok(new DashboardSummaryDto
        {
            CompanyId = companyId,
            CompanyName = company.Name,
            OrdersHistory = ordersHistory,
            TopProducts = topProducts
        });
    }
}
