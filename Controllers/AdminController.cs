using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderManagementApi.Services;

namespace OrderManagementApi.Controllers;

[Authorize(Roles = "admin")]
[ApiController]
[Route("api/[controller]")]
public class AdminController : BaseApiController
{
    private readonly IAdminService _adminService;
    private readonly IExcelService _excelService;
    private readonly IOrderService _orderService;

    public AdminController(IAdminService adminService, IExcelService excelService, IOrderService orderService)
    {
        _adminService = adminService;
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
        var summary = await _adminService.GetCompanySummaryAsync(companyId);
        if (summary == null)
        {
            return NotFound(new { message = "Empresa no encontrada." });
        }
        return Ok(summary);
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
        var stats = await _adminService.GetGlobalStatsAsync();
        return Ok(stats);
    }
}
