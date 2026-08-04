using ClosedXML.Excel;
using OrderManagementApi.Dtos;

namespace OrderManagementApi.Services;

public interface IExcelService
{
    byte[] ExportOrdersToExcel(List<OrderResponseDto> orders);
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
}
