// Test fixtures migrate or clear data. Keep all drivers on the named local database.
module.exports = function testDatabaseUrl(value, name) {
  const url = URL.parse(value ?? "");
  if (
    !url ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]", "postgres", "db"].includes(
      url.hostname,
    ) ||
    url.pathname !== "/" + name ||
    ["host", "hostaddr", "dbname", "database", "service"].some((key) =>
      url.searchParams.has(key),
    )
  ) {
    throw new Error(
      "Provide a dedicated local PostgreSQL database named " + name + ".",
    );
  }
  return url;
};
