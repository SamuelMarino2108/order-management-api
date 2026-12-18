using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using OrderManagementApi.Dtos;
using OrderManagementApi.Services;

namespace OrderManagementApi.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class OrderController : BaseApiController
{
    private readonly IOrderService _orderService;
    private readonly IExcelService _excelService;

    public OrderController(IOrderService orderService, IExcelService excelService)
    {
        _orderService = orderService;
        _excelService = excelService;
    }

    [HttpGet]
    public async Task<IActionResult> Get(
        [FromQuery] int? companyId,
        [FromQuery] bool? isClosed,
        [FromQuery] string? searchId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;

        var allOrders = await _orderService.GetOrdersAsync(CurrentUserId, CurrentUserRole, companyId, isClosed, searchId);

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

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        try
        {
            var order = await _orderService.GetOrderByIdAsync(id, CurrentUserId, CurrentUserRole);
            if (order == null)
            {
                return NotFound(new { message = "Orden no encontrada." });
            }
            return Ok(order);
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }

    [HttpPost]
    [EnableRateLimiting("writes")]
    public async Task<IActionResult> Create([FromBody] OrderCreateDto createDto)
    {
        try
        {
            if (CurrentUserRole == "admin")
            {
                return BadRequest(new { message = "Los usuarios administradores no pueden crear órdenes." });
            }

            var orders = await _orderService.CreateOrdersAsync(createDto, CurrentUserId);
            return Ok(orders);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    [EnableRateLimiting("writes")]
    public async Task<IActionResult> Update(int id, [FromBody] OrderUpdateDto updateDto)
    {
        try
        {
            var order = await _orderService.UpdateOrderAsync(id, updateDto, CurrentUserId);
            return Ok(order);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("{id}/history")]
    public async Task<IActionResult> GetHistory(int id)
    {
        try
        {
            var history = await _orderService.GetOrderHistoryAsync(id, CurrentUserId, CurrentUserRole);
            return Ok(history);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }

    [HttpGet("{id}/export")]
    public async Task<IActionResult> ExportSingle(int id, [FromQuery] bool confirmExportOpen = false)
    {
        try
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
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }

    [HttpGet("export")]
    public async Task<IActionResult> Export(
        [FromQuery] int? companyId,
        [FromQuery] bool? isClosed,
        [FromQuery] string? searchId,
        [FromQuery] bool confirmExportOpen = false)
    {
        var orders = await _orderService.GetOrdersAsync(CurrentUserId, CurrentUserRole, companyId, isClosed, searchId);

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
            $"reporte_ordenes_{DateTime.UtcNow:yyyyMMddHHmmss}.xlsx"
        );
    }
}
