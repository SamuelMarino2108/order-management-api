using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace OrderManagementApi.Controllers;

public class BaseApiController : ControllerBase
{
    protected int CurrentUserId => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
    protected string CurrentUserRole => User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;
}
