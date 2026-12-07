/* =====================================================================
   UniEvents - database setup (run once in SSMS)
   - Creates the UniEventsDataB database and its 5 tables
     (Users, Categories, Events, Registrations, ActivityLogs) and the speed indexes
   - Matches the UniEventsAPI models exactly:
       * Events.PosterPath exists (needed for poster uploads)
       * Registrations.RegisteredAt / CheckInTime are datetimeoffset
         (the C# model uses DateTimeOffset)
   - Adds the 5 starting categories
   ===================================================================== */

IF DB_ID('UniEventsDataB') IS NULL
    CREATE DATABASE UniEventsDataB;
GO

USE UniEventsDataB;
GO
CREATE TABLE dbo.Users (
    Id            int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    FullName      nvarchar(100)  NOT NULL,
    Email         nvarchar(150)  NOT NULL UNIQUE,
    PasswordHash  nvarchar(500)  NOT NULL,
    Role          nvarchar(20)   NOT NULL DEFAULT ('Student'),
    IsActive      bit            NOT NULL DEFAULT (1),
    TwoFactorEnabled       bit            NOT NULL DEFAULT (0),
    TotpSecret             nvarchar(500)  NULL,
    RecoveryCodes          nvarchar(2000) NULL,
    LastTotpStep           bigint         NULL,
    OrganizerRequestStatus nvarchar(20)   NULL,
    OrganizerRequestedAt   datetimeoffset NULL,
    OrganizerRequestReason nvarchar(500)  NULL,
    CONSTRAINT CK_Users_Role CHECK (Role IN ('Student', 'Organizer', 'Admin')),
    CONSTRAINT CK_Users_OrganizerRequestStatus CHECK (OrganizerRequestStatus IS NULL OR OrganizerRequestStatus IN ('Pending', 'Approved', 'Rejected'))
);
GO

CREATE TABLE dbo.Categories (
    Id    int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    Name  nvarchar(50) NOT NULL UNIQUE
);
GO

CREATE TABLE dbo.Events (
    Id               int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    Title            nvarchar(150)  NOT NULL,
    Description      nvarchar(2000) NOT NULL,
    EventDate        date           NOT NULL,
    StartTime        time(7)        NOT NULL,
    Venue            nvarchar(150)  NOT NULL,
    Capacity         int            NOT NULL,
    Status           nvarchar(20)   NOT NULL DEFAULT ('Pending'),
    RegistrationMode nvarchar(20)   NOT NULL CONSTRAINT DF_Events_RegistrationMode DEFAULT ('Open'),
    RejectReason     nvarchar(300)  NULL,
    CategoryId       int            NOT NULL,
    OrganizerId      int            NOT NULL,
    PosterPath       nvarchar(300)  NULL,
    CONSTRAINT FK_Events_Categories       FOREIGN KEY (CategoryId)  REFERENCES dbo.Categories (Id),
    CONSTRAINT FK_Events_Users            FOREIGN KEY (OrganizerId) REFERENCES dbo.Users (Id),
    CONSTRAINT CK_Events_Capacity         CHECK (Capacity > 0),
    CONSTRAINT CK_Events_Status           CHECK (Status IN ('Pending', 'Approved', 'Rejected', 'Cancelled')),
    CONSTRAINT CK_Events_RegistrationMode CHECK (RegistrationMode IN ('Open', 'Approval'))
);
GO

CREATE TABLE dbo.Registrations (
    Id            int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    UserId        int             NOT NULL,
    EventId       int             NOT NULL,
    Status        nvarchar(20)    NOT NULL CONSTRAINT DF_Reg_Status DEFAULT ('Confirmed'),
    RegisteredAt  datetimeoffset  NOT NULL DEFAULT (SYSDATETIMEOFFSET()),
    CheckInTime   datetimeoffset  NULL,
    CONSTRAINT UQ_Reg_User_Event UNIQUE (UserId, EventId),
    CONSTRAINT FK_Reg_Users  FOREIGN KEY (UserId)  REFERENCES dbo.Users (Id),
    CONSTRAINT FK_Reg_Events FOREIGN KEY (EventId) REFERENCES dbo.Events (Id),
    CONSTRAINT CK_Reg_Status CHECK (Status IN ('Confirmed', 'Pending', 'Waitlisted', 'Rejected', 'Cancelled'))
);
GO

-- E5 (Uwera): activity log - who did what, when, on which event or user, from which IP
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
GO

-- F3 (Uwera, Mihigo): indexes for the event feed, seat counts, dashboards and the activity log
CREATE INDEX IX_Events_Status_Date     ON dbo.Events (Status, EventDate, StartTime);
CREATE INDEX IX_Events_Organizer       ON dbo.Events (OrganizerId);
CREATE INDEX IX_Reg_Event_Status       ON dbo.Registrations (EventId, Status) INCLUDE (RegisteredAt, CheckInTime);
CREATE INDEX IX_ActivityLogs_CreatedAt ON dbo.ActivityLogs (CreatedAt DESC);
CREATE INDEX IX_ActivityLogs_User      ON dbo.ActivityLogs (UserId, CreatedAt DESC);
CREATE INDEX IX_ActivityLogs_Action    ON dbo.ActivityLogs (Action, CreatedAt DESC);
GO

INSERT INTO dbo.Categories (Name)
SELECT v.Name
FROM (VALUES ('Academic'), ('Sports'), ('Spiritual'), ('Social'), ('Career')) AS v(Name)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Categories c WHERE c.Name = v.Name);
GO

-- ============================================================
-- Activity logs (Uwera)
-- One row per important application action.
-- UserId becomes NULL if the associated user is deleted,
-- preserving the historical activity record.
-- ============================================================

IF OBJECT_ID(N'dbo.ActivityLogs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ActivityLogs (
        Id         bigint IDENTITY(1,1) NOT NULL,
        UserId     int              NULL,
        Action     nvarchar(50)     NOT NULL,
        EntityType nvarchar(30)     NULL,
        EntityId   int              NULL,
        Details    nvarchar(400)    NULL,
        IpAddress  nvarchar(45)     NULL,
        CreatedAt  datetimeoffset(7) NOT NULL
            CONSTRAINT DF_ActivityLogs_CreatedAt
            DEFAULT (TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')),

        CONSTRAINT PK_ActivityLogs PRIMARY KEY (Id),
        CONSTRAINT FK_ActivityLogs_Users
            FOREIGN KEY (UserId)
            REFERENCES dbo.Users (Id)
            ON DELETE SET NULL
    );
END;
GO

-- Supports the admin dashboard's newest-first activity feed.
IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.ActivityLogs')
      AND name = N'IX_ActivityLogs_CreatedAt_Id'
)
BEGIN
    CREATE INDEX IX_ActivityLogs_CreatedAt_Id
    ON dbo.ActivityLogs (CreatedAt DESC, Id DESC)
    INCLUDE (UserId, Action, EntityType, EntityId, Details);
END;
GO

-- Supports activity history filtered by Action and ordered newest first.
IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.ActivityLogs')
      AND name = N'IX_ActivityLogs_Action_CreatedAt_Id'
)
BEGIN
    CREATE INDEX IX_ActivityLogs_Action_CreatedAt_Id
    ON dbo.ActivityLogs (Action, CreatedAt DESC, Id DESC)
    INCLUDE (UserId, EntityType, EntityId, Details);
END;
GO
