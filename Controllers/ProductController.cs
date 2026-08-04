using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderManagementApi.Dtos;
using OrderManagementApi.Services;

namespace OrderManagementApi.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ProductController : BaseApiController
{
    private readonly IProductService _productService;

    public ProductController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        bool isAdmin = CurrentUserRole == "admin";
        var products = await _productService.GetAllProductsAsync(includeInactive: isAdmin);
        return Ok(products);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var product = await _productService.GetProductByIdAsync(id);
        if (product == null)
        {
            return NotFound(new { message = "Producto no encontrado." });
        }

        if (CurrentUserRole != "admin" && !product.IsActive)
        {
            return NotFound(new { message = "Producto no encontrado." });
        }

        return Ok(product);
    }

    [Authorize(Roles = "admin")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ProductCreateDto createDto)
    {
        try
        {
            var product = await _productService.CreateProductAsync(createDto, CurrentUserId);
            return CreatedAtAction(nameof(GetById), new { id = product.Id }, product);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] ProductUpdateDto updateDto)
    {
        try
        {
            var product = await _productService.UpdateProductAsync(id, updateDto, CurrentUserId);
            return Ok(product);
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

    [Authorize(Roles = "admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _productService.DeleteProductAsync(id, CurrentUserId);
        if (!result)
        {
            return NotFound(new { message = "Producto no encontrado." });
        }
        return Ok(new { message = "Producto desactivado correctamente (eliminación lógica)." });
    }

    [Authorize(Roles = "admin")]
    [HttpGet("{id}/history")]
    public async Task<IActionResult> GetHistory(int id)
    {
        var history = await _productService.GetProductHistoryAsync(id);
        return Ok(history);
    }
}
