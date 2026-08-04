using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace OrderManagementApi.Models;

[Table("orders")]
public class Order
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [Column("company_id")]
    public int CompanyId { get; set; }

    [Required]
    [Column("created_by")]
    public int CreatedById { get; set; }

    [Required]
    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey("CompanyId")]
    public virtual Company Company { get; set; } = null!;

    [ForeignKey("CreatedById")]
    public virtual User Creator { get; set; } = null!;

    public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
    public virtual ICollection<OrderHistory> OrderHistories { get; set; } = new List<OrderHistory>();

    // Calculated fields (not mapped to DB)
    [NotMapped]
    public bool IsClosed => DateTime.UtcNow > CreatedAt.AddDays(5);
}
