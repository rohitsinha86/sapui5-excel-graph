@Metadata.layer: #CUSTOMER
@UI.headerInfo: {
  typeName: 'Workbook',
  typeNamePlural: 'Workbooks',
  title: { type: #STANDARD, value: 'WorkbookName' },
  description: { type: #STANDARD, value: 'WorksheetName' }
}
annotate entity ZC_Workbook with
{

  @UI.facet: [
    {
      id: 'GeneralInfo',
      purpose: #STANDARD,
      type: #IDENTIFICATION_REFERENCE,
      label: 'General Information',
      position: 10
    },
    {
      id: 'SharePointDetails',
      purpose: #STANDARD,
      type: #FIELDGROUP_REFERENCE,
      label: 'SharePoint Details',
      targetQualifier: 'SharePoint',
      position: 20
    },
    {
      id: 'SyncDetails',
      purpose: #STANDARD,
      type: #FIELDGROUP_REFERENCE,
      label: 'Sync Configuration',
      targetQualifier: 'Sync',
      position: 30
    }
  ]

  @UI: {
    lineItem: [{ position: 10, importance: #HIGH }],
    identification: [{ position: 10 }],
    selectionField: [{ position: 10 }]
  }
  WorkbookName;

  @UI: {
    lineItem: [{ position: 20, importance: #HIGH, criticality: 'StatusCriticality' }],
    identification: [{ position: 20 }],
    selectionField: [{ position: 20 }]
  }
  StatusText;

  @UI: {
    lineItem: [{ position: 30, importance: #MEDIUM }],
    fieldGroup: [{ qualifier: 'SharePoint', position: 10 }]
  }
  SiteId;

  @UI: {
    lineItem: [{ position: 40, importance: #LOW }],
    fieldGroup: [{ qualifier: 'SharePoint', position: 20 }]
  }
  DriveId;

  @UI: {
    fieldGroup: [{ qualifier: 'SharePoint', position: 30 }]
  }
  ItemId;

  @UI: {
    lineItem: [{ position: 50, importance: #MEDIUM }],
    identification: [{ position: 30 }]
  }
  WorksheetName;

  @UI: {
    identification: [{ position: 40 }],
    fieldGroup: [{ qualifier: 'Sync', position: 10 }]
  }
  DataRange;

  @UI: {
    identification: [{ position: 50 }],
    fieldGroup: [{ qualifier: 'Sync', position: 20 }],
    selectionField: [{ position: 30 }]
  }
  SyncTarget;

  @UI: {
    lineItem: [{ position: 60, importance: #HIGH }],
    fieldGroup: [{ qualifier: 'Sync', position: 30 }]
  }
  LastSyncedAt;

  @UI: {
    lineItem: [
      { type: #FOR_ACTION, dataAction: 'syncToJira', label: 'Sync to Jira', position: 10 },
      { type: #FOR_ACTION, dataAction: 'setActive', label: 'Set Active', position: 20 },
      { type: #FOR_ACTION, dataAction: 'setInactive', label: 'Set Inactive', position: 30 }
    ]
  }
  WorkbookUUID;

  @UI.hidden: true
  Status;

  @UI: {
    identification: [{ position: 90 }]
  }
  CreatedBy;

  @UI: {
    identification: [{ position: 100 }]
  }
  CreatedAt;

  @UI.hidden: true
  LastChangedBy;

  @UI.hidden: true
  LastChangedAt;

  @UI.hidden: true
  LocalLastChanged;

}
