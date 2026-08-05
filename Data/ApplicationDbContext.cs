using Microsoft.EntityFrameworkCore;
using OrderManagementApi.Models;

namespace OrderManagementApi.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<Company> Companies { get; set; } = null!;
    public DbSet<User> Users { get; set; } = null!;
    public DbSet<UserCompany> UserCompanies { get; set; } = null!;
    public DbSet<Product> Products { get; set; } = null!;
    public DbSet<ProductHistory> ProductHistories { get; set; } = null!;
    public DbSet<Order> Orders { get; set; } = null!;
    public DbSet<OrderItem> OrderItems { get; set; } = null!;
    public DbSet<OrderHistory> OrderHistories { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // users configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();

            // Almacena el rol como texto ('admin' / 'normal') en columna VARCHAR
            entity.Property(u => u.Role)
                .HasConversion(
                    v => v.ToString().ToLower(),
                    v => Enum.Parse<UserRole>(v, ignoreCase: true)
                );

            entity.HasOne(u => u.Creator)
                .WithMany(u => u.CreatedUsers)
                .HasForeignKey(u => u.CreatedById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // user_companies configuration
        modelBuilder.Entity<UserCompany>(entity =>
        {
            entity.HasIndex(uc => new { uc.UserId, uc.CompanyId }).IsUnique();

            entity.HasOne(uc => uc.User)
                .WithMany(u => u.UserCompanies)
                .HasForeignKey(uc => uc.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(uc => uc.Company)
                .WithMany(c => c.UserCompanies)
                .HasForeignKey(uc => uc.CompanyId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // products configuration
        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasIndex(p => p.IsActive);
            entity.HasIndex(p => p.Code);

            entity.HasOne(p => p.Creator)
                .WithMany(u => u.Products)
                .HasForeignKey(p => p.CreatedById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // product_history configuration
        modelBuilder.Entity<ProductHistory>(entity =>
        {
            entity.HasIndex(ph => ph.ProductId);

            entity.HasOne(ph => ph.Product)
                .WithMany(p => p.ProductHistories)
                .HasForeignKey(ph => ph.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(ph => ph.Changer)
                .WithMany(u => u.ProductHistories)
                .HasForeignKey(ph => ph.ChangedById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // orders configuration
        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasIndex(o => o.CompanyId);
            entity.HasIndex(o => o.CreatedById);
            entity.HasIndex(o => o.IsClosed);
            entity.HasIndex(o => o.CreatedAt);

            entity.HasOne(o => o.Company)
                .WithMany(c => c.Orders)
                .HasForeignKey(o => o.CompanyId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(o => o.Creator)
                .WithMany(u => u.Orders)
                .HasForeignKey(o => o.CreatedById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // order_items configuration
        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.HasOne(oi => oi.Order)
                .WithMany(o => o.OrderItems)
                .HasForeignKey(oi => oi.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(oi => oi.Product)
                .WithMany(p => p.OrderItems)
                .HasForeignKey(oi => oi.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // order_history configuration
        modelBuilder.Entity<OrderHistory>(entity =>
        {
            entity.HasOne(oh => oh.Order)
                .WithMany(o => o.OrderHistories)
                .HasForeignKey(oh => oh.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(oh => oh.Changer)
                .WithMany(u => u.OrderHistories)
                .HasForeignKey(oh => oh.ChangedById)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
