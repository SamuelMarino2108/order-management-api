using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace OrderManagementApi.Controllers;

public class BaseApiController : ControllerBase
{
    protected int CurrentUserId => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("nameid")?.Value ?? User.FindFirst("sub")?.Value, out var id) ? id : 0;
    protected string CurrentUserRole => User.FindFirst(ClaimTypes.Role)?.Value ?? User.FindFirst("role")?.Value ?? string.Empty;
}
