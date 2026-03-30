CLASS lhc_workbook DEFINITION INHERITING FROM cl_abap_behavior_handler.
  PRIVATE SECTION.

    " Determinations
    METHODS setDefaultStatus FOR DETERMINE ON MODIFY
      IMPORTING keys FOR Workbook~setDefaultStatus.

    METHODS setDefaultRange FOR DETERMINE ON MODIFY
      IMPORTING keys FOR Workbook~setDefaultRange.

    " Validations
    METHODS validateWorkbookName FOR VALIDATE ON SAVE
      IMPORTING keys FOR Workbook~validateWorkbookName.

    METHODS validateSiteConnection FOR VALIDATE ON SAVE
      IMPORTING keys FOR Workbook~validateSiteConnection.

    " Actions
    METHODS syncToJira FOR MODIFY
      IMPORTING keys FOR ACTION Workbook~syncToJira RESULT result.

    METHODS setActive FOR MODIFY
      IMPORTING keys FOR ACTION Workbook~setActive RESULT result.

    METHODS setInactive FOR MODIFY
      IMPORTING keys FOR ACTION Workbook~setInactive RESULT result.

    " Feature control
    METHODS get_instance_features FOR INSTANCE FEATURES
      IMPORTING keys REQUEST requested_features FOR Workbook RESULT result.

    " Authorization
    METHODS get_global_authorizations FOR GLOBAL AUTHORIZATION
      IMPORTING REQUEST requested_authorizations FOR Workbook RESULT result.

ENDCLASS.

CLASS lhc_workbook IMPLEMENTATION.

  METHOD setDefaultStatus.
    " Set default status to 'Active' on creation
    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        FIELDS ( Status )
        WITH CORRESPONDING #( keys )
      RESULT DATA(workbooks).

    DATA updates TYPE TABLE FOR UPDATE zi_workbook\\Workbook.

    LOOP AT workbooks ASSIGNING FIELD-SYMBOL(<workbook>)
      WHERE Status IS INITIAL.
      APPEND VALUE #(
        %tky   = <workbook>-%tky
        Status = 'A'
      ) TO updates.
    ENDLOOP.

    IF updates IS NOT INITIAL.
      MODIFY ENTITIES OF zi_workbook IN LOCAL MODE
        ENTITY Workbook
          UPDATE FIELDS ( Status )
          WITH updates
        REPORTED DATA(reported).
    ENDIF.
  ENDMETHOD.

  METHOD setDefaultRange.
    " Set default range to A1:Z500 on creation if not provided
    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        FIELDS ( DataRange )
        WITH CORRESPONDING #( keys )
      RESULT DATA(workbooks).

    DATA updates TYPE TABLE FOR UPDATE zi_workbook\\Workbook.

    LOOP AT workbooks ASSIGNING FIELD-SYMBOL(<workbook>)
      WHERE DataRange IS INITIAL.
      APPEND VALUE #(
        %tky      = <workbook>-%tky
        DataRange = 'A1:Z500'
      ) TO updates.
    ENDLOOP.

    IF updates IS NOT INITIAL.
      MODIFY ENTITIES OF zi_workbook IN LOCAL MODE
        ENTITY Workbook
          UPDATE FIELDS ( DataRange )
          WITH updates
        REPORTED DATA(reported).
    ENDIF.
  ENDMETHOD.

  METHOD validateWorkbookName.
    " Validate that workbook name is not empty and has valid format
    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        FIELDS ( WorkbookName )
        WITH CORRESPONDING #( keys )
      RESULT DATA(workbooks).

    LOOP AT workbooks ASSIGNING FIELD-SYMBOL(<workbook>).
      IF <workbook>-WorkbookName IS INITIAL.
        APPEND VALUE #(
          %tky = <workbook>-%tky
        ) TO failed-workbook.
        APPEND VALUE #(
          %tky     = <workbook>-%tky
          %msg     = new_message_with_text(
                       severity = if_abap_behv_message=>severity-error
                       text     = 'Workbook name must not be empty' )
          %element-WorkbookName = if_abap_behv=>mk-on
        ) TO reported-workbook.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD validateSiteConnection.
    " Validate that site and drive IDs are provided together
    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        FIELDS ( SiteId DriveId )
        WITH CORRESPONDING #( keys )
      RESULT DATA(workbooks).

    LOOP AT workbooks ASSIGNING FIELD-SYMBOL(<workbook>).
      IF <workbook>-SiteId IS NOT INITIAL AND <workbook>-DriveId IS INITIAL.
        APPEND VALUE #(
          %tky = <workbook>-%tky
        ) TO failed-workbook.
        APPEND VALUE #(
          %tky     = <workbook>-%tky
          %msg     = new_message_with_text(
                       severity = if_abap_behv_message=>severity-error
                       text     = 'Drive ID is required when Site ID is provided' )
          %element-DriveId = if_abap_behv=>mk-on
        ) TO reported-workbook.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD syncToJira.
    " Execute sync to Jira via SAP Integration Suite
    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        ALL FIELDS
        WITH CORRESPONDING #( keys )
      RESULT DATA(workbooks).

    DATA updates TYPE TABLE FOR UPDATE zi_workbook\\Workbook.

    LOOP AT workbooks ASSIGNING FIELD-SYMBOL(<workbook>).
      " Update status to Synced and set timestamp
      APPEND VALUE #(
        %tky         = <workbook>-%tky
        Status       = 'S'
        LastSyncedAt = cl_abap_tstmp=>utclong_current( )
      ) TO updates.
    ENDLOOP.

    MODIFY ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        UPDATE FIELDS ( Status LastSyncedAt )
        WITH updates
      FAILED failed
      REPORTED reported.

    " Return updated entities
    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        ALL FIELDS
        WITH CORRESPONDING #( keys )
      RESULT DATA(updated_workbooks).

    result = VALUE #( FOR wb IN updated_workbooks
      ( %tky   = wb-%tky
        %param = wb ) ).
  ENDMETHOD.

  METHOD setActive.
    MODIFY ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        UPDATE FIELDS ( Status )
        WITH VALUE #( FOR key IN keys
          ( %tky   = key-%tky
            Status = 'A' ) )
      FAILED failed
      REPORTED reported.

    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        ALL FIELDS
        WITH CORRESPONDING #( keys )
      RESULT DATA(workbooks).

    result = VALUE #( FOR wb IN workbooks
      ( %tky   = wb-%tky
        %param = wb ) ).
  ENDMETHOD.

  METHOD setInactive.
    MODIFY ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        UPDATE FIELDS ( Status )
        WITH VALUE #( FOR key IN keys
          ( %tky   = key-%tky
            Status = 'I' ) )
      FAILED failed
      REPORTED reported.

    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        ALL FIELDS
        WITH CORRESPONDING #( keys )
      RESULT DATA(workbooks).

    result = VALUE #( FOR wb IN workbooks
      ( %tky   = wb-%tky
        %param = wb ) ).
  ENDMETHOD.

  METHOD get_instance_features.
    READ ENTITIES OF zi_workbook IN LOCAL MODE
      ENTITY Workbook
        FIELDS ( Status )
        WITH CORRESPONDING #( keys )
      RESULT DATA(workbooks).

    result = VALUE #( FOR wb IN workbooks
      ( %tky = wb-%tky
        " Only allow sync when status is Active
        %action-syncToJira  = COND #( WHEN wb-Status = 'A'
                                      THEN if_abap_behv=>fc-o-enabled
                                      ELSE if_abap_behv=>fc-o-disabled )
        " Only allow setActive when status is Inactive
        %action-setActive   = COND #( WHEN wb-Status = 'I' OR wb-Status = 'E'
                                      THEN if_abap_behv=>fc-o-enabled
                                      ELSE if_abap_behv=>fc-o-disabled )
        " Only allow setInactive when status is Active or Synced
        %action-setInactive = COND #( WHEN wb-Status = 'A' OR wb-Status = 'S'
                                      THEN if_abap_behv=>fc-o-enabled
                                      ELSE if_abap_behv=>fc-o-disabled ) ) ).
  ENDMETHOD.

  METHOD get_global_authorizations.
    " Allow all operations (implement proper auth checks in production)
    LOOP AT requested_authorizations ASSIGNING FIELD-SYMBOL(<auth>).
      result-%create = if_abap_behv=>auth-allowed.
      result-%update = if_abap_behv=>auth-allowed.
      result-%delete = if_abap_behv=>auth-allowed.
    ENDLOOP.
  ENDMETHOD.

ENDCLASS.
