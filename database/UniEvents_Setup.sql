SELECT
       @@SERVERNAME AS ServerName,
       DB_NAME() AS DatabaseName,
       SYSDATETIME() AS ServerTime;