/* =====================================================================
   UniEvents - ONE script for a hosted database (MonsterASP.NET, Azure SQL, ...)
   = UniEvents_Setup.sql + seed/demo_data.sql + seed/more_demo_data.sql, without the
     first lines that make and select the database (the host already made it for you).
   In SSMS: connect to the hosted server, pick YOUR database in the toolbar drop-down,
   open this file and press Execute. Run it on an EMPTY database (it creates the tables).
   Every demo account's password: Demo@2026
   ===================================================================== */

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


/* ======== demo_data.sql ======== */
/* =====================================================================
   Demo data for the presentation (I3/I7 - Frank)
   - 1 Admin, 1 Organizer, 3 Students        password for all: Demo@2026
   - 5 events: Open and Approval modes, one waiting for admin approval, two full
   - registrations in every status: Confirmed, Pending, Waitlisted
   - Eric has asked to become an organizer (B3), so the admin's request tab has an entry
   - a little activity-log history, so the dashboards and the log are not empty
   Run AFTER UniEvents_Setup.sql (7 Dec version, with the ActivityLogs table).
   Safe to run more than once (nothing is added twice). Event dates are always in the coming week.
   Admin and Organizer are asked to set up MFA at their first sign-in (E4) - part of the demo.
   ===================================================================== */
-- 1. Accounts (the hashes are ASP.NET Core password hashes of "Demo@2026")
INSERT INTO dbo.Users (FullName, Email, PasswordHash, Role)
SELECT v.FullName, v.Email, v.PasswordHash, v.Role
FROM (VALUES
    (N'UniEvents Admin', N'admin@unievents.test', N'AQAAAAIAAYagAAAAEF2WWN1GnCb/xz/N7EA/PwR0EI8opDukBT0MfnubLliM81L5Oq1/0sFtkcaLW8JQbA==', N'Admin'),
    (N'Grace Mukamana', N'organizer@unievents.test', N'AQAAAAIAAYagAAAAEDC94wMVQmprAhUxlnS/B3RUyxmai+STsWeIHQWjQz+z3f74ZPtCLqJ1vAxBt3YihQ==', N'Organizer'),
    (N'Aline Uwase', N'aline@unievents.test', N'AQAAAAIAAYagAAAAEMbTq2ctV0qA7n6qkvZBr4a8lf9C6619QBPlYv3qbqfI/FN7yUK/8Cv7G3uYCMPdxw==', N'Student'),
    (N'Eric Mugisha', N'eric@unievents.test', N'AQAAAAIAAYagAAAAEAoWanBpYE9h0bWHL7E5LcsI7Hsss6LKz57AEBu8ey9DZR2jVCaiUX4x6I+r15aUOg==', N'Student'),
    (N'Sandrine Ingabire', N'sandrine@unievents.test', N'AQAAAAIAAYagAAAAEGZXqEuPJAsgLI5rvrz9RMgQ15dURGYWfh4TBQJy0CkNm9txM+UX+O3Eg6JFldhXaQ==', N'Student')
) AS v(FullName, Email, PasswordHash, Role)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.Email = v.Email);
GO

-- 2. Events (all by the demo organizer)
DECLARE @organizer int = (SELECT Id FROM dbo.Users WHERE Email = N'organizer@unievents.test');
DECLARE @today date = CAST(SYSDATETIME() AS date);

INSERT INTO dbo.Events (Title, Description, EventDate, StartTime, Venue, Capacity, Status, CategoryId, OrganizerId, RegistrationMode)
SELECT v.Title, v.Description, DATEADD(day, v.InDays, @today), v.StartTime, v.Venue, v.Capacity, v.Status,
       (SELECT Id FROM dbo.Categories WHERE Name = v.Category), @organizer, v.Mode
FROM (VALUES
    (N'AUCA Career Fair 2026', N'Meet employers from Kigali, learn about internships and get your CV checked.', 5, CAST('09:00' AS time), N'Main Auditorium', 150, N'Approved', N'Career', N'Open'),
    (N'Friday Vespers', N'An evening of worship and music to start the Sabbath together.', 2, CAST('18:00' AS time), N'AUCA Church', 3, N'Approved', N'Spiritual', N'Open'),
    (N'Inter-Faculty Football Final', N'IT against Business. Players and fans must be confirmed by the organizer.', 3, CAST('15:30' AS time), N'Sports Ground', 50, N'Approved', N'Sports', N'Approval'),
    (N'Intro to Cloud Computing', N'A hands-on introduction to hosting web apps on Azure. Bring a laptop.', 6, CAST('14:00' AS time), N'IT Lab 2', 40, N'Pending', N'Academic', N'Open'),
    (N'End of Semester Social Night', N'Games, food and music to close the semester. Places are limited.', 7, CAST('19:00' AS time), N'Student Centre', 2, N'Approved', N'Social', N'Approval')
) AS v(Title, Description, InDays, StartTime, Venue, Capacity, Status, Category, Mode)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Events e WHERE e.Title = v.Title);
GO

-- 3. Registrations: every status appears at least once
INSERT INTO dbo.Registrations (UserId, EventId, Status, RegisteredAt)
SELECT u.Id, e.Id, v.Status, DATEADD(minute, v.MinutesAgo * -1, SYSDATETIMEOFFSET())
FROM (VALUES
    (N'aline@unievents.test',    N'Friday Vespers',               N'Confirmed',  300),
    (N'eric@unievents.test',     N'Friday Vespers',               N'Confirmed',  240),
    (N'sandrine@unievents.test', N'Friday Vespers',               N'Confirmed',  180),  -- Vespers is now full
    (N'aline@unievents.test',    N'Inter-Faculty Football Final', N'Pending',    120),  -- waits for the organizer
    (N'eric@unievents.test',     N'Inter-Faculty Football Final', N'Pending',     90),
    (N'sandrine@unievents.test', N'End of Semester Social Night', N'Confirmed',   60),
    (N'eric@unievents.test',     N'End of Semester Social Night', N'Pending',     45),  -- 2 seats held: full
    (N'aline@unievents.test',    N'End of Semester Social Night', N'Waitlisted',  30),  -- moves up if a seat frees
    (N'sandrine@unievents.test', N'AUCA Career Fair 2026',        N'Confirmed',   20)
) AS v(Email, Title, Status, MinutesAgo)
JOIN dbo.Users u  ON u.Email = v.Email
JOIN dbo.Events e ON e.Title = v.Title
WHERE NOT EXISTS (SELECT 1 FROM dbo.Registrations r WHERE r.UserId = u.Id AND r.EventId = e.Id);
GO

-- 4. A waiting organizer request (B3, Mohammed)
UPDATE dbo.Users
SET OrganizerRequestStatus = N'Pending',
    OrganizerRequestReason = N'I lead the AUCA Coding Club and want to post our weekly workshops.',
    OrganizerRequestedAt   = DATEADD(hour, -3, SYSDATETIMEOFFSET())
WHERE Email = N'eric@unievents.test' AND OrganizerRequestStatus IS NULL;
GO

-- 5. Activity-log history (E5, Uwera) - only added once
IF NOT EXISTS (SELECT 1 FROM dbo.ActivityLogs WHERE Details = N'demo data')
BEGIN
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT u.Id, v.Action, v.EntityType,
           CASE v.EntityType WHEN N'Event' THEN (SELECT Id FROM dbo.Events WHERE Title = v.Title) ELSE u.Id END,
           N'demo data', N'127.0.0.1', DATEADD(minute, v.MinutesAgo * -1, SYSDATETIMEOFFSET())
    FROM (VALUES
        (N'organizer@unievents.test', N'EventCreated',       N'Event', N'AUCA Career Fair 2026',        2000),
        (N'organizer@unievents.test', N'EventCreated',       N'Event', N'Friday Vespers',               1900),
        (N'admin@unievents.test',     N'EventApproved',      N'Event', N'AUCA Career Fair 2026',        1800),
        (N'admin@unievents.test',     N'EventApproved',      N'Event', N'Friday Vespers',               1750),
        (N'aline@unievents.test',     N'SignedIn',           N'User',  NULL,                             310),
        (N'aline@unievents.test',     N'JoinedEvent',        N'Event', N'Friday Vespers',                300),
        (N'eric@unievents.test',      N'JoinedEvent',        N'Event', N'Friday Vespers',                240),
        (N'eric@unievents.test',      N'OrganizerRequested', N'User',  NULL,                             180),
        (N'sandrine@unievents.test',  N'JoinedEvent',        N'Event', N'AUCA Career Fair 2026',          20)
    ) AS v(Email, Action, EntityType, Title, MinutesAgo)
    JOIN dbo.Users u ON u.Email = v.Email;
END
GO

SELECT Email, Role, OrganizerRequestStatus FROM dbo.Users WHERE Email LIKE N'%@unievents.test';
SELECT Title, Status, RegistrationMode, Capacity FROM dbo.Events WHERE OrganizerId =
    (SELECT Id FROM dbo.Users WHERE Email = N'organizer@unievents.test');


/* ======== more_demo_data.sql ======== */
/* =====================================================================
   More demo data (Frank, I3) - for a fuller presentation
   - 45 students, 4 more organizers (password for every account: Demo@2026)
   - 25 events in every status: Approved (upcoming and past), Pending, Rejected, Cancelled
   - Registrations in every status: Confirmed, Pending, Waitlisted, Rejected, Cancelled,
     plus check-ins for past events, so every dashboard has numbers and charts
   - 4 organizer requests (3 waiting, 1 rejected), 2 inactive students, activity-log history

   Run AFTER UniEvents_Setup.sql (demo_data.sql is optional - run it first if you want it too).
   Safe to run more than once: nothing is added twice. Event dates are counted from today,
   so the data always has events this week, next month and in the past.
   ===================================================================== */
SET NOCOUNT ON;

-- Every seeded account uses this ASP.NET Core password hash of "Demo@2026".
DECLARE @hash nvarchar(500) = N'AQAAAAIAAYagAAAAEF2WWN1GnCb/xz/N7EA/PwR0EI8opDukBT0MfnubLliM81L5Oq1/0sFtkcaLW8JQbA==';

/* ---------- 1. Students (45) ---------- */
INSERT INTO dbo.Users (FullName, Email, PasswordHash, Role, IsActive)
SELECT v.FullName, v.Email, @hash, N'Student', v.Active
FROM (VALUES
    (N'Aline Kamikazi',      N'aline.kamikazi@student.auca.test', 1),
    (N'Jean Mugabo',         N'jean.mugabo@student.auca.test', 1),
    (N'Grace Uwase',         N'grace.uwase@student.auca.test', 1),
    (N'Patrick Niyonzima',   N'patrick.niyonzima@student.auca.test', 1),
    (N'Divine Umutoni',      N'divine.umutoni@student.auca.test', 1),
    (N'Eric Habimana',       N'eric.habimana@student.auca.test', 1),
    (N'Claudine Mukeshimana',N'claudine.mukeshimana@student.auca.test', 1),
    (N'Olivier Nshimiyimana',N'olivier.nshimiyimana@student.auca.test', 1),
    (N'Sandrine Iradukunda', N'sandrine.iradukunda@student.auca.test', 1),
    (N'Kevin Ishimwe',       N'kevin.ishimwe@student.auca.test', 1),
    (N'Ange Uwimana',        N'ange.uwimana@student.auca.test', 1),
    (N'Fabrice Nkurunziza',  N'fabrice.nkurunziza@student.auca.test', 1),
    (N'Diane Ingabire',      N'diane.ingabire@student.auca.test', 1),
    (N'Samuel Tuyishime',    N'samuel.tuyishime@student.auca.test', 1),
    (N'Josiane Mutesi',      N'josiane.mutesi@student.auca.test', 1),
    (N'Emmanuel Hakizimana', N'emmanuel.hakizimana@student.auca.test', 1),
    (N'Clarisse Uwera',      N'clarisse.uwera@student.auca.test', 1),
    (N'Yves Manzi',          N'yves.manzi@student.auca.test', 1),
    (N'Esther Nyirahabimana',N'esther.nyirahabimana@student.auca.test', 1),
    (N'David Mugisha',       N'david.mugisha@student.auca.test', 1),
    (N'Nadia Umubyeyi',      N'nadia.umubyeyi@student.auca.test', 1),
    (N'Thierry Rukundo',     N'thierry.rukundo@student.auca.test', 1),
    (N'Chantal Murekatete',  N'chantal.murekatete@student.auca.test', 1),
    (N'Moses Bizimana',      N'moses.bizimana@student.auca.test', 1),
    (N'Ruth Akimana',        N'ruth.akimana@student.auca.test', 1),
    (N'Isaac Ndayisaba',     N'isaac.ndayisaba@student.auca.test', 1),
    (N'Ariane Keza',         N'ariane.keza@student.auca.test', 1),
    (N'Gilbert Twagirayezu', N'gilbert.twagirayezu@student.auca.test', 1),
    (N'Vanessa Uwamahoro',   N'vanessa.uwamahoro@student.auca.test', 1),
    (N'Benjamin Ntwari',     N'benjamin.ntwari@student.auca.test', 1),
    (N'Liliane Mukamana',    N'liliane.mukamana@student.auca.test', 1),
    (N'Christian Gatete',    N'christian.gatete@student.auca.test', 1),
    (N'Peace Uwineza',       N'peace.uwineza@student.auca.test', 1),
    (N'Jonathan Shema',      N'jonathan.shema@student.auca.test', 1),
    (N'Solange Nyiraneza',   N'solange.nyiraneza@student.auca.test', 1),
    (N'Daniel Kayitare',     N'daniel.kayitare@student.auca.test', 1),
    (N'Belyse Ishimwe',      N'belyse.ishimwe@student.auca.test', 1),
    (N'Joseph Sibomana',     N'joseph.sibomana@student.auca.test', 1),
    (N'Gloria Umuhoza',      N'gloria.umuhoza@student.auca.test', 1),
    (N'Prince Mutabazi',     N'prince.mutabazi@student.auca.test', 1),
    (N'Honorine Musabyimana',N'honorine.musabyimana@student.auca.test', 1),
    (N'Arnold Cyubahiro',    N'arnold.cyubahiro@student.auca.test', 1),
    (N'Mireille Ineza',      N'mireille.ineza@student.auca.test', 1),
    (N'Steven Kwizera',      N'steven.kwizera@student.auca.test', 0),   -- inactive (admin switched off)
    (N'Pacifique Nsengiyumva', N'pacifique.nsengiyumva@student.auca.test', 0)
) AS v(FullName, Email, Active)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.Email = v.Email);

/* ---------- 2. Organizers (4 more; each must set up MFA at first sign-in) ---------- */
INSERT INTO dbo.Users (FullName, Email, PasswordHash, Role)
SELECT v.FullName, v.Email, @hash, N'Organizer'
FROM (VALUES
    (N'Rwanda Tech Club',  N'techclub@unievents.test'),
    (N'Drama Society',     N'drama@unievents.test'),
    (N'Students Union',    N'union@unievents.test'),
    (N'AUCA Chaplaincy',   N'chaplaincy@unievents.test')
) AS v(FullName, Email)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.Email = v.Email);

/* ---------- 3. Organizer requests (B3): 3 waiting, 1 rejected ---------- */
UPDATE u SET OrganizerRequestStatus = v.Status, OrganizerRequestReason = v.Reason,
    OrganizerRequestedAt = DATEADD(hour, -v.HoursAgo, SYSDATETIMEOFFSET())
FROM dbo.Users u
JOIN (VALUES
    (N'grace.uwase@student.auca.test',      N'Pending',  N'I chair the AUCA Debate Club and we hold a debate every Thursday.', 2),
    (N'patrick.niyonzima@student.auca.test',N'Pending',  N'I lead the Robotics Lab and want to post our build nights and demos.', 26),
    (N'divine.umutoni@student.auca.test',   N'Pending',  N'Secretary of the Film Club; we screen a film every second Friday.', 70),
    (N'kevin.ishimwe@student.auca.test',    N'Rejected', N'I want to organise parties.', 120)
) AS v(Email, Status, Reason, HoursAgo) ON v.Email = u.Email
WHERE u.OrganizerRequestStatus IS NULL;
GO

/* ---------- 4. Events (25) ---------- */
IF OBJECT_ID('tempdb..#seedEvents') IS NOT NULL DROP TABLE #seedEvents;
CREATE TABLE #seedEvents (
    Title nvarchar(150), Description nvarchar(2000), InDays int, StartTime time(7), Venue nvarchar(150),
    Capacity int, Status nvarchar(20), Category nvarchar(50), Mode nvarchar(20), Organizer nvarchar(150),
    RejectReason nvarchar(300), Interested int   -- how many students try to join (more than Capacity = waitlist)
);

INSERT INTO #seedEvents VALUES
-- Approved, coming up
(N'Hackathon Night', N'Build something in 12 hours with your team. Food, mentors and prizes from Kigali start-ups.', 4, '18:00', N'Main Hall B', 40, N'Approved', N'Academic', N'Open', N'techclub@unievents.test', NULL, 36),
(N'AI Study Jam', N'A hands-on afternoon with machine-learning notebooks. Bring a laptop.', 9, '14:00', N'IT Lab 3', 20, N'Approved', N'Academic', N'Open', N'techclub@unievents.test', NULL, 30),
(N'Web Development Bootcamp', N'Two hours on HTML, CSS and JavaScript for beginners.', 13, '10:00', N'IT Lab 1', 30, N'Approved', N'Academic', N'Approval', N'techclub@unievents.test', NULL, 22),
(N'Open Mic Evening', N'Poetry, songs and comedy from AUCA students. Sign up at the door to perform.', 10, '19:00', N'Amphitheatre', 60, N'Approved', N'Social', N'Open', N'drama@unievents.test', NULL, 25),
(N'Drama Night: The Return', N'The Drama Society''s end-of-semester play.', 15, '18:30', N'Main Auditorium', 25, N'Approved', N'Social', N'Approval', N'drama@unievents.test', NULL, 32),
(N'Career Fair 2026', N'Meet employers from banks, telecoms and NGOs. Bring printed CVs.', 11, '09:00', N'Sports Hall', 150, N'Approved', N'Career', N'Open', N'union@unievents.test', NULL, 38),
(N'CV and Interview Clinic', N'One-to-one CV reviews and mock interviews with HR professionals.', 6, '13:00', N'Library Room 2', 15, N'Approved', N'Career', N'Approval', N'union@unievents.test', NULL, 21),
(N'Year-end Mixer', N'Music, food and games to close the year together.', 19, '17:00', N'Student Centre Garden', 100, N'Approved', N'Social', N'Open', N'union@unievents.test', NULL, 30),
(N'Inter-Faculty Football Cup', N'Final match: Information Technology against Business Administration.', 3, '15:30', N'Sports Ground', 80, N'Approved', N'Sports', N'Open', N'union@unievents.test', NULL, 28),
(N'Basketball 3x3 Tournament', N'Register a team of three. Places are limited.', 8, '16:00', N'Basketball Court', 12, N'Approved', N'Sports', N'Approval', N'union@unievents.test', NULL, 16),
(N'Sabbath Vespers', N'An evening of worship and music to welcome the Sabbath.', 2, '18:00', N'AUCA Church', 200, N'Approved', N'Spiritual', N'Open', N'chaplaincy@unievents.test', NULL, 34),
(N'Christmas Carol Service', N'Carols, readings and a Christmas message for the whole campus.', 17, '17:30', N'AUCA Church', 250, N'Approved', N'Spiritual', N'Open', N'chaplaincy@unievents.test', NULL, 27),
-- Approved, already happened (these have check-ins)
(N'Career Talk: Cloud Jobs', N'Engineers from Kigali talk about careers in cloud computing.', -2, '10:00', N'Hall A', 35, N'Approved', N'Career', N'Open', N'techclub@unievents.test', NULL, 33),
(N'Cyber Security Awareness Day', N'How to protect your accounts and spot phishing.', -6, '09:30', N'Main Auditorium', 50, N'Approved', N'Academic', N'Open', N'techclub@unievents.test', NULL, 29),
(N'Week of Prayer Opening', N'Opening service of the Week of Prayer.', -9, '08:00', N'AUCA Church', 200, N'Approved', N'Spiritual', N'Open', N'chaplaincy@unievents.test', NULL, 40),
(N'Freshers Welcome Party', N'Meet the new students and the clubs on campus.', -21, '16:00', N'Student Centre', 120, N'Approved', N'Social', N'Open', N'union@unievents.test', NULL, 37),
(N'Volleyball Friendly Match', N'AUCA against University of Kigali.', -13, '15:00', N'Sports Ground', 60, N'Approved', N'Sports', N'Open', N'union@unievents.test', NULL, 24),
(N'Theatre Workshop', N'Voice, movement and stage presence with a professional actor.', -4, '14:00', N'Amphitheatre', 18, N'Approved', N'Social', N'Approval', N'drama@unievents.test', NULL, 18),
-- Waiting for admin approval
(N'Cloud Computing Workshop', N'Host your first web app on Azure. Bring a laptop.', 12, '14:00', N'IT Lab 2', 40, N'Pending', N'Academic', N'Open', N'techclub@unievents.test', NULL, 0),
(N'Talent Show Auditions', N'Auditions for the January talent show.', 20, '15:00', N'Amphitheatre', 50, N'Pending', N'Social', N'Approval', N'drama@unievents.test', NULL, 0),
(N'Entrepreneurship Breakfast', N'Breakfast with young founders from Kigali.', 16, '07:30', N'Cafeteria', 40, N'Pending', N'Career', N'Approval', N'union@unievents.test', NULL, 0),
-- Rejected by the admin
(N'All-night Gaming Marathon', N'Twelve hours of games in the computer lab.', 14, '20:00', N'IT Lab 1', 30, N'Rejected', N'Social', N'Open', N'techclub@unievents.test', N'Labs may not be used overnight. Please choose an evening time that ends by 22:00.', 0),
(N'Beach Trip to Rubavu', N'A day trip to Lake Kivu.', 22, '06:00', N'Main Gate', 45, N'Rejected', N'Social', N'Open', N'union@unievents.test', N'Off-campus trips need the Dean of Students'' written approval first.', 0),
-- Cancelled by the organizer
(N'Robotics Demo Day', N'Show-and-tell of the robots built this semester.', 5, '11:00', N'IT Lab 3', 40, N'Cancelled', N'Academic', N'Open', N'techclub@unievents.test', NULL, 15),
(N'Charity Fun Run', N'5 km run around campus to raise money for the community health centre.', -3, '07:00', N'Main Gate', 100, N'Cancelled', N'Sports', N'Open', N'union@unievents.test', NULL, 12);

DECLARE @today date = CAST(SYSDATETIME() AS date);

INSERT INTO dbo.Events (Title, Description, EventDate, StartTime, Venue, Capacity, Status, RegistrationMode,
    RejectReason, CategoryId, OrganizerId)
SELECT s.Title, s.Description, DATEADD(day, s.InDays, @today), s.StartTime, s.Venue, s.Capacity, s.Status, s.Mode,
    s.RejectReason, c.Id, o.Id
FROM #seedEvents s
JOIN dbo.Categories c ON c.Name = s.Category
JOIN dbo.Users o ON o.Email = s.Organizer
WHERE NOT EXISTS (SELECT 1 FROM dbo.Events e WHERE e.Title = s.Title);

/* ---------- 5. Registrations ----------
   For each Approved or Cancelled event, the first "Interested" seeded students (in a mixed order) join it:
   - within capacity: Confirmed (Approval events: some Pending, a few Rejected); about 5% later left (Cancelled)
   - beyond capacity: Waitlisted
   - cancelled events: everyone Cancelled
   - past events: about 80% of confirmed students were checked in, around the start time */
;WITH candidates AS (
    SELECT e.Id AS EventId, e.Capacity, e.Status AS EventStatus, e.RegistrationMode, e.EventDate, e.StartTime,
           u.Id AS UserId, s.Interested,
           ROW_NUMBER() OVER (PARTITION BY e.Id ORDER BY ABS(CHECKSUM(u.Id * 31 + e.Id * 17)), u.Id) AS rn,
           ABS(CHECKSUM(u.Id * 13 + e.Id * 7)) % 100 AS dice
    FROM #seedEvents s
    JOIN dbo.Users o ON o.Email = s.Organizer
    JOIN dbo.Events e ON e.Title = s.Title AND e.OrganizerId = o.Id   -- only events this script created
    CROSS JOIN dbo.Users u
    WHERE s.Status IN (N'Approved', N'Cancelled')
      AND u.Role = N'Student' AND u.IsActive = 1 AND u.Email LIKE N'%@student.auca.test'
),
chosen AS (
    SELECT c.*,
        CASE
            WHEN c.EventStatus = N'Cancelled' THEN N'Cancelled'
            WHEN c.rn > c.Capacity THEN N'Waitlisted'
            WHEN c.RegistrationMode = N'Approval' AND c.EventDate >= @today AND c.dice < 30 THEN N'Pending'
            WHEN c.RegistrationMode = N'Approval' AND c.dice BETWEEN 30 AND 34 THEN N'Rejected'
            WHEN c.dice >= 95 THEN N'Cancelled'
            ELSE N'Confirmed'
        END AS RegStatus,
        -- event start as a local (Kigali, +02:00) date and time
        DATEADD(minute, DATEPART(hour, c.StartTime) * 60 + DATEPART(minute, c.StartTime), CAST(c.EventDate AS datetime2)) AS StartsAt
    FROM candidates c
    WHERE c.rn <= c.Interested
)
INSERT INTO dbo.Registrations (UserId, EventId, Status, RegisteredAt, CheckInTime)
SELECT ch.UserId, ch.EventId, ch.RegStatus,
    CASE
        WHEN ch.EventDate < @today
            THEN TODATETIMEOFFSET(DATEADD(hour, -(24 + ch.dice * 5), ch.StartsAt), '+02:00')
        ELSE DATEADD(minute, -(30 + ch.dice * 97), SYSDATETIMEOFFSET())
    END,
    CASE
        WHEN ch.EventDate < @today AND ch.RegStatus = N'Confirmed' AND ch.dice < 80
            THEN TODATETIMEOFFSET(DATEADD(minute, -20 + (ch.dice % 50), ch.StartsAt), '+02:00')
        ELSE NULL
    END
FROM chosen ch
WHERE NOT EXISTS (SELECT 1 FROM dbo.Registrations r WHERE r.UserId = ch.UserId AND r.EventId = ch.EventId);

/* ---------- 6. Activity-log history (only added once; marked with IP 10.10.0.1) ---------- */
IF NOT EXISTS (SELECT 1 FROM dbo.ActivityLogs WHERE IpAddress = N'10.10.0.1')
BEGIN
    DECLARE @admin int = (SELECT TOP 1 Id FROM dbo.Users WHERE Role = N'Admin' ORDER BY Id);

    -- organizers created their events about three weeks before each event (never in the future)
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT e.OrganizerId, N'EventCreated', N'Event', e.Id, e.Title, N'10.10.0.1',
        CASE WHEN DATEADD(day, -21, e.EventDate) > @today
             THEN DATEADD(day, -2, SYSDATETIMEOFFSET())
             ELSE TODATETIMEOFFSET(DATEADD(hour, 10, CAST(DATEADD(day, -21, e.EventDate) AS datetime2)), '+02:00') END
    FROM #seedEvents s JOIN dbo.Events e ON e.Title = s.Title;

    -- the admin approved or rejected them a day later
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT @admin, CASE WHEN e.Status = N'Rejected' THEN N'EventRejected' ELSE N'EventApproved' END, N'Event', e.Id,
        COALESCE(e.RejectReason, e.Title), N'10.10.0.1',
        CASE WHEN DATEADD(day, -20, e.EventDate) > @today
             THEN DATEADD(day, -1, SYSDATETIMEOFFSET())
             ELSE TODATETIMEOFFSET(DATEADD(hour, 11, CAST(DATEADD(day, -20, e.EventDate) AS datetime2)), '+02:00') END
    FROM #seedEvents s JOIN dbo.Events e ON e.Title = s.Title
    WHERE @admin IS NOT NULL AND e.Status IN (N'Approved', N'Rejected', N'Cancelled');

    -- cancellations by organizers
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT e.OrganizerId, N'EventCancelled', N'Event', e.Id, e.Title, N'10.10.0.1', DATEADD(day, -1, SYSDATETIMEOFFSET())
    FROM #seedEvents s JOIN dbo.Events e ON e.Title = s.Title
    WHERE e.Status = N'Cancelled';

    -- students joining and being checked in (one entry per registration / check-in)
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT r.UserId, N'JoinedEvent', N'Event', r.EventId, r.Status, N'10.10.0.1', r.RegisteredAt
    FROM dbo.Registrations r JOIN dbo.Events e ON e.Id = r.EventId JOIN #seedEvents s ON s.Title = e.Title;

    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT e.OrganizerId, N'CheckedIn', N'Event', r.EventId, u.FullName, N'10.10.0.1', r.CheckInTime
    FROM dbo.Registrations r JOIN dbo.Events e ON e.Id = r.EventId JOIN #seedEvents s ON s.Title = e.Title
    JOIN dbo.Users u ON u.Id = r.UserId
    WHERE r.CheckInTime IS NOT NULL;

    -- organizer requests, and a few failed sign-ins in the last day (for the Security card)
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT u.Id, N'OrganizerRequested', N'User', u.Id, u.OrganizerRequestReason, N'10.10.0.1', u.OrganizerRequestedAt
    FROM dbo.Users u WHERE u.Email LIKE N'%@student.auca.test' AND u.OrganizerRequestStatus IS NOT NULL;

    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    VALUES (NULL, N'SignInFailed', N'User', NULL, N'kevin.ishimwe@student.auca.test', N'10.10.0.1', DATEADD(minute, -95, SYSDATETIMEOFFSET())),
           (NULL, N'SignInFailed', N'User', NULL, N'kevin.ishimwe@student.auca.test', N'10.10.0.1', DATEADD(minute, -94, SYSDATETIMEOFFSET())),
           (NULL, N'SignInFailed', N'User', NULL, N'unknown@gmail.com',               N'10.10.0.1', DATEADD(hour, -6, SYSDATETIMEOFFSET()));
END;

/* ---------- 7. What was loaded ---------- */
SELECT Role, COUNT(*) AS Accounts, SUM(CASE WHEN IsActive = 0 THEN 1 ELSE 0 END) AS Inactive
FROM dbo.Users GROUP BY Role ORDER BY Role;

SELECT e.Status, COUNT(*) AS Events,
    SUM(CASE WHEN e.EventDate >= CAST(SYSDATETIME() AS date) THEN 1 ELSE 0 END) AS Upcoming
FROM dbo.Events e GROUP BY e.Status ORDER BY e.Status;

SELECT r.Status, COUNT(*) AS Registrations, SUM(CASE WHEN r.CheckInTime IS NOT NULL THEN 1 ELSE 0 END) AS CheckedIn
FROM dbo.Registrations r GROUP BY r.Status ORDER BY r.Status;

DROP TABLE #seedEvents;
GO
