/* =====================================================================
   004 - integration fix (Frank, I3) for databases created BEFORE 7 Dec
   - Users.OrganizerRequestReason  (Mohammed B3: the reason a student gives)
   - dbo.ActivityLogs table         (Uwera E5: activity log, dashboards)
   - Speed indexes                  (Uwera / Mihigo F3)
   New databases do not need this: UniEvents_Setup.sql already has it all.
   Safe to run more than once.
   ===================================================================== */
USE UniEventsDataB;
GO

IF COL_LENGTH('dbo.Users', 'OrganizerRequestReason') IS NULL
    ALTER TABLE dbo.Users ADD OrganizerRequestReason nvarchar(500) NULL;
GO

IF OBJECT_ID('dbo.ActivityLogs', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.ActivityLogs (
        Id          bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_ActivityLogs PRIMARY KEY,
        UserId      int             NULL,
        Action      nvarchar(50)    NOT NULL,
        EntityType  nvarchar(30)    NULL,
        EntityId    int             NULL,
        Details     nvarchar(400)   NULL,
        IpAddress   nvarchar(45)    NULL,
        CreatedAt   datetimeoffset  NOT NULL CONSTRAINT DF_ActivityLogs_CreatedAt DEFAULT (SYSDATETIMEOFFSET()),
        CONSTRAINT FK_ActivityLogs_Users FOREIGN KEY (UserId) REFERENCES dbo.Users (Id)
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Events_Status_Date' AND object_id = OBJECT_ID('dbo.Events'))
    CREATE INDEX IX_Events_Status_Date ON dbo.Events (Status, EventDate, StartTime);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Events_Organizer' AND object_id = OBJECT_ID('dbo.Events'))
    CREATE INDEX IX_Events_Organizer ON dbo.Events (OrganizerId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Reg_Event_Status' AND object_id = OBJECT_ID('dbo.Registrations'))
    CREATE INDEX IX_Reg_Event_Status ON dbo.Registrations (EventId, Status) INCLUDE (RegisteredAt, CheckInTime);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ActivityLogs_CreatedAt' AND object_id = OBJECT_ID('dbo.ActivityLogs'))
    CREATE INDEX IX_ActivityLogs_CreatedAt ON dbo.ActivityLogs (CreatedAt DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ActivityLogs_User' AND object_id = OBJECT_ID('dbo.ActivityLogs'))
    CREATE INDEX IX_ActivityLogs_User ON dbo.ActivityLogs (UserId, CreatedAt DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ActivityLogs_Action' AND object_id = OBJECT_ID('dbo.ActivityLogs'))
    CREATE INDEX IX_ActivityLogs_Action ON dbo.ActivityLogs (Action, CreatedAt DESC);
GO
