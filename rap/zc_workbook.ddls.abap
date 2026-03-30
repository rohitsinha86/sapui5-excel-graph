@AbapCatalog.viewEnhancementCategory: [#NONE]
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Workbook Projection View'
@ObjectModel.usageType: {
  serviceQuality: #X,
  sizeCategory: #S,
  dataClass: #MIXED
}
@Search.searchable: true
@Metadata.allowExtensions: true
define root view entity ZC_Workbook
  provider contract transactional_query
  as projection on ZI_Workbook
{
  key WorkbookUUID,

      @Search.defaultSearchElement: true
      @Search.fuzzinessThreshold: 0.8
      WorkbookName,

      SiteId,
      DriveId,
      ItemId,

      @Search.defaultSearchElement: true
      WorksheetName,

      DataRange,
      SyncTarget,
      StatusText,
      Status,
      LastSyncedAt,
      CreatedBy,
      CreatedAt,
      LastChangedBy,
      LastChangedAt,
      LocalLastChanged
}
