using NpgsqlTypes;

namespace OrderManagementApi.Models;

public enum UserRole
{
    [PgName("admin")]
    Admin,
    [PgName("normal")]
    Normal
}
