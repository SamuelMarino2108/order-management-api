# Dockerfile para desplegar OrderManagementApi en Render
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copiar proyecto y restaurar dependencias
COPY ["OrderManagementApi.csproj", "./"]
RUN dotnet restore "OrderManagementApi.csproj"

# Copiar el código y compilar la publicación
COPY . .
RUN dotnet publish "OrderManagementApi.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Etapa final / Runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .

# Render asigna dinámicamente la variable PORT (por defecto 8080)
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "OrderManagementApi.dll"]
