/* =====================================================================
   003 - Mihigo (C1 joining options, C2 registration statuses, F3 index)
   Reconciled with 001_registration_mode_and_statuses.sql and UniEvents_Setup.sql.
   - Ensures dbo.Events.RegistrationMode ('Open' | 'Approval', default 'Open').
   - Ensures dbo.Registrations.Status defaults to 'Confirmed', migrates any
     remaining 'Registered' rows to 'Confirmed', and enforces:
     CHECK (Status IN ('Confirmed', 'Pending', 'Waitlisted', 'Cancelled', 'Rejected')).
   - Adds covering index IX_Reg_Event_Status on (EventId, Status)
     INCLUDE (RegisteredAt, CheckInTime) for faster seat counting and waitlist ordering.
   Safe to run whether or not 001 was already applied, and safe to rerun.
   Does NOT drop tables or destroy existing data.
   ===================================================================== */

USE UniEventsDataB;
GO

SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    -- 1. Pre-flight check: abort cleanly if unexpected registration Status values exist.
    IF EXISTS (
        SELECT 1
        FROM dbo.Registrations
        WHERE Status IS NULL
           OR Status NOT IN (
               'Registered', 'Confirmed', 'Pending',
               'Waitlisted', 'Cancelled', 'Rejected'
           )
    )
    BEGIN
        THROW 50010, 'Migration 003 aborted: dbo.Registrations contains unexpected Status values.', 1;
    END;

    -- 2. Ensure Events.RegistrationMode column, default ('Open'), and CHECK constraint exist.
    IF COL_LENGTH('dbo.Events', 'RegistrationMode') IS NULL
    BEGIN
        EXEC(N'
            ALTER TABLE dbo.Events
            ADD RegistrationMode nvarchar(20) NOT NULL
                CONSTRAINT DF_Events_RegistrationMode DEFAULT (''Open'');
        ');
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM sys.default_constraints dc
        JOIN sys.columns c
          ON c.object_id = dc.parent_object_id
         AND c.column_id = dc.parent_column_id
        WHERE dc.parent_object_id = OBJECT_ID(N'dbo.Events')
          AND c.name = N'RegistrationMode'
    )
    BEGIN
        EXEC(N'
            ALTER TABLE dbo.Events
            ADD CONSTRAINT DF_Events_RegistrationMode
            DEFAULT (''Open'') FOR RegistrationMode;
        ');
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM sys.check_constraints cc
        WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Events')
          AND (
              cc.parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Events'), N'RegistrationMode', N'ColumnId')
              OR cc.definition LIKE N'%RegistrationMode%'
          )
    )
    BEGIN
        EXEC(N'
            ALTER TABLE dbo.Events
            ADD CONSTRAINT CK_Events_RegistrationMode
            CHECK (RegistrationMode IN (''Open'', ''Approval''));
        ');
    END;

    -- 3. Reconcile Registrations.Status DEFAULT constraint to DF_Reg_Status ('Confirmed').
    IF NOT EXISTS (
        SELECT 1
        FROM sys.default_constraints dc
        JOIN sys.columns c
          ON c.object_id = dc.parent_object_id
         AND c.column_id = dc.parent_column_id
        WHERE dc.parent_object_id = OBJECT_ID(N'dbo.Registrations')
          AND c.name = N'Status'
          AND dc.name = N'DF_Reg_Status'
          AND dc.definition LIKE N'%Confirmed%'
    )
    BEGIN
        DECLARE @dropDefaultSql nvarchar(max) = NULL;
        SELECT @dropDefaultSql =
            N'ALTER TABLE dbo.Registrations DROP CONSTRAINT ' + QUOTENAME(dc.name) + N';'
        FROM sys.default_constraints dc
        JOIN sys.columns c
          ON c.object_id = dc.parent_object_id
         AND c.column_id = dc.parent_column_id
        WHERE dc.parent_object_id = OBJECT_ID(N'dbo.Registrations')
          AND c.name = N'Status';

        IF @dropDefaultSql IS NOT NULL
            EXEC sp_executesql @dropDefaultSql;

        EXEC(N'
            ALTER TABLE dbo.Registrations
            ADD CONSTRAINT DF_Reg_Status DEFAULT (''Confirmed'') FOR Status;
        ');
    END;

    -- 4. Reconcile Registrations.Status CHECK constraint and migrate 'Registered' -> 'Confirmed'.
    DECLARE @hasExpectedCheck bit = 0;
    IF EXISTS (
        SELECT 1
        FROM sys.check_constraints cc
        WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Registrations')
          AND cc.name = N'CK_Reg_Status'
          AND cc.definition LIKE N'%Confirmed%'
          AND cc.definition LIKE N'%Pending%'
          AND cc.definition LIKE N'%Waitlisted%'
          AND cc.definition LIKE N'%Cancelled%'
          AND cc.definition LIKE N'%Rejected%'
          AND cc.definition NOT LIKE N'%Registered%'
    )
    AND NOT EXISTS (
        SELECT 1
        FROM sys.check_constraints cc
        WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Registrations')
          AND cc.name <> N'CK_Reg_Status'
          AND (
              cc.parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Registrations'), N'Status', N'ColumnId')
              OR cc.definition LIKE N'%Status%'
          )
    )
    BEGIN
        SET @hasExpectedCheck = 1;
    END;

    IF @hasExpectedCheck = 0
    BEGIN
        DECLARE @dropCheckSql nvarchar(max) = N'';
        SELECT @dropCheckSql = @dropCheckSql
            + N'ALTER TABLE dbo.Registrations DROP CONSTRAINT ' + QUOTENAME(cc.name) + N';'
        FROM sys.check_constraints cc
        WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Registrations')
          AND (
              cc.parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Registrations'), N'Status', N'ColumnId')
              OR cc.definition LIKE N'%Status%'
          );

        IF LEN(@dropCheckSql) > 0
            EXEC sp_executesql @dropCheckSql;

        UPDATE dbo.Registrations
        SET Status = 'Confirmed'
        WHERE Status = 'Registered';

        EXEC(N'
            ALTER TABLE dbo.Registrations
            ADD CONSTRAINT CK_Reg_Status
            CHECK (Status IN (''Confirmed'', ''Pending'', ''Waitlisted'', ''Cancelled'', ''Rejected''));
        ');
    END
    ELSE
    BEGIN
        -- Still safe if called again after 001
        UPDATE dbo.Registrations
        SET Status = 'Confirmed'
        WHERE Status = 'Registered';
    END;

    -- 5. Add covering index for fast seat counting and waitlist queue ordering (F3).
    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_Reg_Event_Status'
          AND object_id = OBJECT_ID(N'dbo.Registrations')
    )
    BEGIN
        CREATE INDEX IX_Reg_Event_Status
            ON dbo.Registrations (EventId, Status)
            INCLUDE (RegisteredAt, CheckInTime);
    END;

    COMMIT TRANSACTION;
    PRINT 'Migration 003 completed successfully.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    THROW;
END CATCH;
GO
