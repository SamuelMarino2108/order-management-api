using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrderManagementApi.Data;
using OrderManagementApi.Dtos;
using OrderManagementApi.Services;

namespace OrderManagementApi.Controllers;

[Authorize(Roles = "admin")]
[ApiController]
[Route("api/[controller]")]
public class AdminController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly IExcelService _excelService;
    private readonly IOrderService _orderService;

    public AdminController(ApplicationDbContext context, IExcelService excelService, IOrderService orderService)
    {
        _context = context;
        _excelService = excelService;
        _orderService = orderService;
    }

    /// <summary>
    /// Obtiene el resumen de órdenes e información de una empresa específica para el panel admin.
    /// Incluye historial de órdenes por mes y los productos más pedidos.
    /// </summary>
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

    /// <summary>
    /// Obtiene todas las órdenes de una empresa (para el panel de Resumen del admin),
    /// con filtros y paginación.
    /// </summary>
    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders(
        [FromQuery] int? companyId,
        [FromQuery] bool? isClosed,
        [FromQuery] string? searchId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;

        // Admin can see all orders (no userId restriction)
        var allOrders = await _orderService.GetOrdersAsync(null, "admin", companyId, isClosed, searchId);

        var totalItems = allOrders.Count;
        var paginated = allOrders
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return Ok(new
        {
            TotalItems = totalItems,
            Page = page,
            PageSize = pageSize,
            TotalPages = (int)Math.Ceiling((double)totalItems / pageSize),
            Data = paginated
        });
    }

    /// <summary>
    /// Obtiene el historial de cambios de una orden (panel Admin - Resumen).
    /// </summary>
    [HttpGet("orders/{orderId}/history")]
    public async Task<IActionResult> GetOrderHistory(int orderId)
    {
        try
        {
            var history = await _orderService.GetOrderHistoryAsync(orderId, CurrentUserId, "admin");
            return Ok(history);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Exporta una orden específica a Excel (panel Admin).
    /// </summary>
    [HttpGet("orders/{id}/export")]
    public async Task<IActionResult> ExportSingle(int id, [FromQuery] bool confirmExportOpen = false)
    {
        var order = await _orderService.GetOrderByIdAsync(id, CurrentUserId, CurrentUserRole);
        if (order == null)
        {
            return NotFound(new { message = $"No se encontró el pedido #{id}." });
        }

        if (!order.IsClosed && !confirmExportOpen)
        {
            return BadRequest(new
            {
                message = $"El pedido #{id} aún está abierto. ¿Está seguro que desea exportarlo?",
                requiresConfirmation = true
            });
        }

        var fileContents = _excelService.ExportSingleOrderToExcel(order);
        var safeCompanyName = string.Concat(order.CompanyName.Split(Path.GetInvalidFileNameChars())).Replace(" ", "_");
        return File(
            fileContents,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            $"pedido_{order.Id}_{safeCompanyName}_{order.CreatedAt:yyyyMMdd}.xlsx"
        );
    }

    /// <summary>
    /// Exporta a Excel las órdenes (panel Admin - Resumen o Órdenes).
    /// Si hay órdenes abiertas y no se confirma, devuelve 400 con requiresConfirmation=true.
    /// </summary>
    [HttpGet("export")]
    public async Task<IActionResult> Export(
        [FromQuery] int? companyId,
        [FromQuery] bool? isClosed,
        [FromQuery] string? searchId,
        [FromQuery] bool confirmExportOpen = false)
    {
        var orders = await _orderService.GetOrdersAsync(null, "admin", companyId, isClosed, searchId);

        if (!orders.Any())
        {
            return BadRequest(new { message = "No hay órdenes para exportar." });
        }

        bool hasOpenOrders = orders.Any(o => !o.IsClosed);

        if (hasOpenOrders && !confirmExportOpen)
        {
            return BadRequest(new
            {
                message = "Existen órdenes abiertas en la selección. ¿Está seguro que desea exportarlas?",
                requiresConfirmation = true
            });
        }

        var fileContents = _excelService.ExportOrdersToExcel(orders);
        return File(
            fileContents,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            $"reporte_admin_{DateTime.UtcNow:yyyyMMddHHmmss}.xlsx"
        );
    }

    /// <summary>
    /// Obtiene estadísticas globales: total de órdenes, empresas activas, usuarios activos.
    /// </summary>
    [HttpGet("stats")]
    public async Task<IActionResult> GetGlobalStats()
    {
        var totalOrders = await _context.Orders.CountAsync();
        var openOrders = await _context.Orders
            .Where(o => o.CreatedAt >= DateTime.UtcNow.AddDays(-5))
            .CountAsync();
        var closedOrders = totalOrders - openOrders;
        var activeCompanies = await _context.Companies.CountAsync(c => c.IsActive);
        var activeUsers = await _context.Users.CountAsync(u => u.IsActive);

        return Ok(new
        {
            TotalOrders = totalOrders,
            OpenOrders = openOrders,
            ClosedOrders = closedOrders,
            ActiveCompanies = activeCompanies,
            ActiveUsers = activeUsers
        });
    }
}
