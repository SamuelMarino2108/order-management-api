using System.ComponentModel.DataAnnotations;

namespace OrderManagementApi.Dtos;

public class OrderCreateDto
{
    [Required]
    [MinLength(1)]
    public List<int> CompanyIds { get; set; } = new();

    [Required]
    [MinLength(1)]
    public List<OrderItemCreateDto> Items { get; set; } = new();
}

public class OrderItemCreateDto
{
    [Required]
    public int ProductId { get; set; }

    [Required]
    [Range(0.01, 1000000.00)]
    public decimal Quantity { get; set; }
}

public class OrderUpdateDto
{
    [Required]
    [MinLength(1)]
    public List<OrderItemCreateDto> Items { get; set; } = new();
}

public class OrderResponseDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public int CreatedById { get; set; }
    public string CreatorName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public bool IsClosed { get; set; }
    public List<OrderItemResponseDto> Items { get; set; } = new();
}

public class OrderItemResponseDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string ProductType { get; set; } = string.Empty;
    public string ProductUnit { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
}

public class OrderHistoryDto
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public string ChangedField { get; set; } = string.Empty;
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    public int ChangedById { get; set; }
    public string ChangedByUsername { get; set; } = string.Empty;
    public DateTime ChangedAt { get; set; }
}
