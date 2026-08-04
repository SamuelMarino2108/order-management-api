using ClosedXML.Excel;
using OrderManagementApi.Dtos;

namespace OrderManagementApi.Services;

public interface IExcelService
{
    byte[] ExportOrdersToExcel(List<OrderResponseDto> orders);
    byte[] ExportSingleOrderToExcel(OrderResponseDto order);
}

public class ExcelService : IExcelService
{
    public byte[] ExportOrdersToExcel(List<OrderResponseDto> orders)
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Ordenes");

        worksheet.Cell(1, 1).Value = "FECHA";
        worksheet.Cell(1, 2).Value = "RAZÓN SOCIAL";
        worksheet.Cell(1, 3).Value = "TIPO";
        worksheet.Cell(1, 4).Value = "CÓDIGO";
        worksheet.Cell(1, 5).Value = "PRODUCTO";
        worksheet.Cell(1, 6).Value = "UNIDAD";
        worksheet.Cell(1, 7).Value = "CANTIDAD";

        var headerRange = worksheet.Range("A1:G1");
        headerRange.Style.Font.Bold = true;
        headerRange.Style.Fill.BackgroundColor = XLColor.LightGray;

        int row = 2;
        foreach (var order in orders)
        {
            foreach (var item in order.Items)
            {
                worksheet.Cell(row, 1).Value = order.CreatedAt.ToString("dd/MM/yyyy");
                worksheet.Cell(row, 2).Value = order.CompanyName;
                worksheet.Cell(row, 3).Value = item.ProductType;
                worksheet.Cell(row, 4).Value = item.ProductCode;
                worksheet.Cell(row, 5).Value = item.ProductName;
                worksheet.Cell(row, 6).Value = item.ProductUnit;
                worksheet.Cell(row, 7).Value = item.Quantity;
                row++;
            }
        }

        worksheet.Columns().AdjustToContents();

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    public byte[] ExportSingleOrderToExcel(OrderResponseDto order)
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add($"Pedido_{order.Id}");

        // Cabecera / Información del Pedido
        worksheet.Cell(1, 1).Value = $"INFORMACIÓN DEL PEDIDO #{order.Id}";
        worksheet.Range("A1:G1").Merge();
        worksheet.Range("A1:G1").Style.Font.SetBold().Font.SetFontSize(13).Font.SetFontColor(XLColor.FromHtml("#1E293B"));
        worksheet.Range("A1:G1").Style.Fill.BackgroundColor = XLColor.FromHtml("#F1F5F9");

        worksheet.Cell(2, 1).Value = "Razón Social:";
        worksheet.Cell(2, 1).Style.Font.Bold = true;
        worksheet.Cell(2, 2).Value = order.CompanyName;

        worksheet.Cell(2, 4).Value = "Fecha Pedido:";
        worksheet.Cell(2, 4).Style.Font.Bold = true;
        worksheet.Cell(2, 5).Value = order.CreatedAt.ToString("dd/MM/yyyy HH:mm");

        worksheet.Cell(3, 1).Value = "Creado Por:";
        worksheet.Cell(3, 1).Style.Font.Bold = true;
        worksheet.Cell(3, 2).Value = order.CreatorName ?? $"Usuario #{order.CreatedById}";

        worksheet.Cell(3, 4).Value = "Estado:";
        worksheet.Cell(3, 4).Style.Font.Bold = true;
        worksheet.Cell(3, 5).Value = order.IsClosed ? "Cerrado" : "Abierto";

        // Tabla de Productos en la Fila 5
        worksheet.Cell(5, 1).Value = "FECHA";
        worksheet.Cell(5, 2).Value = "RAZÓN SOCIAL";
        worksheet.Cell(5, 3).Value = "TIPO / CATEGORÍA";
        worksheet.Cell(5, 4).Value = "CÓDIGO";
        worksheet.Cell(5, 5).Value = "PRODUCTO";
        worksheet.Cell(5, 6).Value = "UNIDAD";
        worksheet.Cell(5, 7).Value = "CANTIDAD";

        var headerRange = worksheet.Range("A5:G5");
        headerRange.Style.Font.Bold = true;
        headerRange.Style.Font.FontColor = XLColor.White;
        headerRange.Style.Fill.BackgroundColor = XLColor.FromHtml("#2563EB");

        int row = 6;
        foreach (var item in order.Items)
        {
            worksheet.Cell(row, 1).Value = order.CreatedAt.ToString("dd/MM/yyyy");
            worksheet.Cell(row, 2).Value = order.CompanyName;
            worksheet.Cell(row, 3).Value = item.ProductType;
            worksheet.Cell(row, 4).Value = item.ProductCode;
            worksheet.Cell(row, 5).Value = item.ProductName;
            worksheet.Cell(row, 6).Value = item.ProductUnit;
            worksheet.Cell(row, 7).Value = item.Quantity;
            row++;
        }

        worksheet.Columns().AdjustToContents();

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }
}
