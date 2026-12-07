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
USE UniEventsDataB;   -- on Azure SQL remove this line
GO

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
