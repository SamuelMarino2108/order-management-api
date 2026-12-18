using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using OrderManagementApi.Dtos;
using OrderManagementApi.Services;

namespace OrderManagementApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IConfiguration _configuration;

    public AuthController(IAuthService authService, IConfiguration configuration)
    {
        _authService = authService;
        _configuration = configuration;
    }

    [HttpPost("login")]
    [EnableRateLimiting("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto loginDto)
    {
        var result = await _authService.LoginAsync(loginDto);
        if (!result.Success)
        {
            if (result.IsInactive)
            {
                var adminContact = _configuration.GetValue<string>("AdminContactInfo") ?? "soporte.admin@empresa.com";
                return StatusCode(403, new { message = result.ErrorMessage, contact = adminContact });
            }
            return BadRequest(new { message = result.ErrorMessage });
        }

        return Ok(new LoginResponseDto
        {
            Token = result.Token!,
            User = result.User!
        });
    }
}
