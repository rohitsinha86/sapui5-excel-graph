sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Column",
    "sap/m/Text",
    "sap/m/Input",
    "sapui5/excelgraph/service/AuthService",
    "sapui5/excelgraph/service/GraphService",
    "sap/ui/core/Fragment",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, JSONModel, MessageToast, MessageBox, Column, Text, Input, AuthService, GraphService, Fragment, Filter, FilterOperator) {
    "use strict";

    return Controller.extend("sapui5.excelgraph.controller.Main", {

        onInit: function () {
            this._graphService = new GraphService();
            this._oAppModel = this.getOwnerComponent().getModel("app");
            this._oConfigModel = this.getOwnerComponent().getModel("config");
        },

        // ──────────────────────────────────────────────
        //  Authentication
        // ──────────────────────────────────────────────

        onLogin: function () {
            var that = this;
            var oAuthService = AuthService.getInstance();
            if (!oAuthService) {
                MessageToast.show(this._i18n("configNotLoaded"));
                return;
            }

            this._setBusy(true);
            oAuthService.login()
                .then(function (oResult) {
                    that._oAppModel.setProperty("/isLoggedIn", true);
                    that._oAppModel.setProperty("/userName", oResult.account.name || oResult.account.username);
                    MessageToast.show(that._i18n("loginSuccess", [oResult.account.name]));
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("loginFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        onLogout: function () {
            var sItemId = this._oAppModel.getProperty("/selectedItemId");
            if (sItemId) {
                this._graphService.closeSession(sItemId);
            }
            var oAuthService = AuthService.getInstance();
            oAuthService.logout();
            this._oAppModel.setProperty("/isLoggedIn", false);
            this._oAppModel.setProperty("/userName", "");
            this._resetWorkbookState();
            MessageToast.show(this._i18n("logoutSuccess"));
        },

        onAvatarPress: function () {
            var oAccount = AuthService.getInstance().getAccount();
            if (oAccount) {
                MessageBox.information(
                    this._i18n("loggedInAs") + "\n" + oAccount.name + "\n" + oAccount.username
                );
            }
        },

        // ──────────────────────────────────────────────
        //  SharePoint Connection
        // ──────────────────────────────────────────────

        onConnectSharePoint: function () {
            var that = this;
            var oConfig = this._oConfigModel.getData();
            var sHostname = oConfig.sharepoint.hostname;
            var sSitePath = oConfig.sharepoint.sitePath;

            this._setBusy(true);
            this._graphService.getSiteId(sHostname, sSitePath)
                .then(function (sSiteId) {
                    that._oAppModel.setProperty("/siteId", sSiteId);
                    return that._graphService.getDrives();
                })
                .then(function (aDrives) {
                    that._oAppModel.setProperty("/drives", aDrives);
                    MessageToast.show(that._i18n("siteConnected"));
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("siteConnectFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        onDriveChange: function (oEvent) {
            var sKey = oEvent.getParameter("selectedItem").getKey();
            this._graphService.setDriveId(sKey);
            this._oAppModel.setProperty("/driveId", sKey);
            this._oAppModel.setProperty("/workbooks", []);
            this._resetWorkbookState();
        },

        // ──────────────────────────────────────────────
        //  Workbook Selection (ValueHelpDialog)
        // ──────────────────────────────────────────────

        onBrowseWorkbooks: function () {
            var that = this;

            if (!this._oAppModel.getProperty("/driveId")) {
                MessageToast.show(this._i18n("selectDriveFirst"));
                return;
            }

            this._setBusy(true);
            this._graphService.listWorkbooks()
                .then(function (aWorkbooks) {
                    that._oAppModel.setProperty("/workbooks", aWorkbooks);
                    return that._getWorkbookDialog();
                })
                .then(function (oDialog) {
                    oDialog.open();
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("loadWorkbooksFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        _getWorkbookDialog: function () {
            var oView = this.getView();
            if (!this._pWorkbookDialog) {
                this._pWorkbookDialog = Fragment.load({
                    id: oView.getId(),
                    name: "sapui5.excelgraph.view.WorkbookSelectDialog",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            return this._pWorkbookDialog;
        },

        onWorkbookSelected: function (oEvent) {
            var oItem = oEvent.getParameter("selectedItem");
            if (!oItem) {
                return;
            }

            var oCtx = oItem.getBindingContext("app");
            var sItemId = oCtx.getProperty("id");
            var sName = oCtx.getProperty("name");

            this._oAppModel.setProperty("/selectedItemId", sItemId);
            this._oAppModel.setProperty("/selectedWorkbook", sName);

            this._openWorkbook(sItemId);
        },

        onWorkbookDialogCancel: function () {
            // nothing to do
        },

        onWorkbookSearch: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oFilter = new Filter("name", FilterOperator.Contains, sValue);
            oEvent.getSource().getBinding("items").filter([oFilter]);
        },

        // ──────────────────────────────────────────────
        //  Open Workbook — session + worksheet list
        // ──────────────────────────────────────────────

        _openWorkbook: function (sItemId) {
            var that = this;
            var sOldItemId = this._oAppModel.getProperty("/selectedItemId");

            // Close previous session if switching workbooks
            var oClosePromise = (sOldItemId && sOldItemId !== sItemId)
                ? this._graphService.closeSession(sOldItemId)
                : Promise.resolve();

            this._setBusy(true);

            oClosePromise.then(function () {
                return that._graphService.createSession(sItemId);
            })
                .then(function () {
                    return that._graphService.getWorksheets(sItemId);
                })
                .then(function (aSheets) {
                    that._oAppModel.setProperty("/worksheets", aSheets);
                    if (aSheets.length > 0) {
                        that._oAppModel.setProperty("/selectedSheet", aSheets[0].name);
                    }
                    MessageToast.show(that._i18n("workbookOpened"));
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("openWorkbookFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        onWorksheetChange: function () {
            // Clear data when switching sheets
            this._oAppModel.setProperty("/rangeData", []);
            this._oAppModel.setProperty("/columns", []);
            this._oAppModel.setProperty("/tables", []);
            this._oAppModel.setProperty("/charts", []);
            this._clearDynamicTable();
        },

        // ──────────────────────────────────────────────
        //  Read Data
        // ──────────────────────────────────────────────

        onReadData: function () {
            var that = this;
            var sItemId = this._oAppModel.getProperty("/selectedItemId");
            var sSheet = this._oAppModel.getProperty("/selectedSheet");
            var sRange = this._oAppModel.getProperty("/range") || "A1:Z500";

            if (!sItemId || !sSheet) {
                MessageToast.show(this._i18n("selectWorksheetFirst"));
                return;
            }

            this._setBusy(true);
            this._graphService.readRange(sItemId, sSheet, sRange)
                .then(function (oRangeData) {
                    that._buildDynamicTable(oRangeData);
                    MessageToast.show(that._i18n("dataLoaded"));
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("readFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        /**
         * Build the sap.m.Table columns and rows dynamically from the Graph range response.
         */
        _buildDynamicTable: function (oRangeData) {
            var aValues = oRangeData.values || [];
            if (aValues.length === 0) {
                this._oAppModel.setProperty("/rangeData", []);
                return;
            }

            // First row = headers
            var aHeaders = aValues[0];
            var aDataRows = aValues.slice(1);

            // Build column info
            var aColumns = aHeaders.map(function (sHeader, i) {
                return { header: sHeader || ("Col " + (i + 1)), index: i };
            });
            this._oAppModel.setProperty("/columns", aColumns);

            // Build row objects keyed by column index
            var aRowObjects = aDataRows.map(function (aRow) {
                var oRow = {};
                aHeaders.forEach(function (_sHeader, i) {
                    oRow["col" + i] = (aRow[i] !== null && aRow[i] !== undefined) ? String(aRow[i]) : "";
                });
                return oRow;
            });
            this._oAppModel.setProperty("/rangeData", aRowObjects);

            // Rebuild table columns and cell template
            this._rebuildTableUI(aColumns);
        },

        _rebuildTableUI: function (aColumns) {
            var oTable = this.byId("dataTable");
            oTable.destroyColumns();

            // Remove current binding template
            oTable.unbindItems();

            // Add columns
            aColumns.forEach(function (oCol) {
                oTable.addColumn(new Column({
                    header: new Text({ text: oCol.header })
                }));
            });

            // Build cell template
            var aCells = aColumns.map(function (oCol) {
                return new Input({
                    value: "{app>col" + oCol.index + "}",
                    type: "Text"
                });
            });

            // Bind items with template
            oTable.bindItems({
                path: "app>/rangeData",
                template: new sap.m.ColumnListItem({
                    cells: aCells
                })
            });
        },

        _clearDynamicTable: function () {
            var oTable = this.byId("dataTable");
            if (oTable) {
                oTable.destroyColumns();
                oTable.unbindItems();
            }
        },

        // ──────────────────────────────────────────────
        //  Update Data (Write back to Excel)
        // ──────────────────────────────────────────────

        onUpdateData: function () {
            var that = this;
            var sItemId = this._oAppModel.getProperty("/selectedItemId");
            var sSheet = this._oAppModel.getProperty("/selectedSheet");
            var sRange = this._oAppModel.getProperty("/range") || "A1:Z500";
            var aColumns = this._oAppModel.getProperty("/columns") || [];
            var aRowObjects = this._oAppModel.getProperty("/rangeData") || [];

            if (!sItemId || !sSheet || aColumns.length === 0) {
                MessageToast.show(this._i18n("noDataToUpdate"));
                return;
            }

            // Rebuild 2D array: headers + data rows
            var aHeaders = aColumns.map(function (oCol) { return oCol.header; });
            var aDataRows = aRowObjects.map(function (oRow) {
                return aColumns.map(function (oCol) {
                    return oRow["col" + oCol.index] || "";
                });
            });

            var aAllValues = [aHeaders].concat(aDataRows);

            // Compute minimum range that covers the data
            var iRows = aAllValues.length;
            var iCols = aHeaders.length;
            var sTargetRange = this._computeRange(sRange, iRows, iCols);

            this._setBusy(true);
            this._graphService.updateRange(sItemId, sSheet, sTargetRange, aAllValues)
                .then(function () {
                    MessageToast.show(that._i18n("updateSuccess"));
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("updateFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        /**
         * Compute a target range string based on actual data dimensions.
         * e.g. if sRange starts at A1 and we have 5 rows x 3 cols => "A1:C5"
         */
        _computeRange: function (sRange, iRows, iCols) {
            // Parse starting cell from range (e.g. "A1:Z500" → "A", 1)
            var aMatch = sRange.match(/^([A-Z]+)(\d+)/i);
            if (!aMatch) {
                return sRange; // fallback to original
            }
            var sStartCol = aMatch[1].toUpperCase();
            var iStartRow = parseInt(aMatch[2], 10);

            var iStartColNum = this._colLetterToNum(sStartCol);
            var sEndCol = this._numToColLetter(iStartColNum + iCols - 1);
            var iEndRow = iStartRow + iRows - 1;

            return sStartCol + iStartRow + ":" + sEndCol + iEndRow;
        },

        _colLetterToNum: function (sCol) {
            var iNum = 0;
            for (var i = 0; i < sCol.length; i++) {
                iNum = iNum * 26 + (sCol.charCodeAt(i) - 64);
            }
            return iNum;
        },

        _numToColLetter: function (iNum) {
            var sResult = "";
            while (iNum > 0) {
                var iRemainder = (iNum - 1) % 26;
                sResult = String.fromCharCode(65 + iRemainder) + sResult;
                iNum = Math.floor((iNum - 1) / 26);
            }
            return sResult;
        },

        // ──────────────────────────────────────────────
        //  Sync to Jira via Integration Suite
        // ──────────────────────────────────────────────

        onSyncToJira: function () {
            var that = this;
            var sItemId = this._oAppModel.getProperty("/selectedItemId");
            var sSheet = this._oAppModel.getProperty("/selectedSheet");
            var sSiteId = this._oAppModel.getProperty("/siteId");
            var sDriveId = this._oAppModel.getProperty("/driveId");

            if (!sItemId || !sSheet) {
                MessageToast.show(this._i18n("selectWorksheetFirst"));
                return;
            }

            var oConfig = this._oConfigModel.getData();
            var sEndpoint = oConfig.integrationSuite && oConfig.integrationSuite.syncEndpoint;
            if (!sEndpoint) {
                MessageBox.error(this._i18n("syncEndpointMissing"));
                return;
            }

            MessageBox.confirm(this._i18n("syncToJiraConfirm"), {
                title: this._i18n("syncToJira"),
                onClose: function (oAction) {
                    if (oAction !== MessageBox.Action.OK) {
                        return;
                    }
                    that._executeSyncToJira(sEndpoint, sSiteId, sDriveId, sItemId, sSheet);
                }
            });
        },

        _executeSyncToJira: function (sEndpoint, sSiteId, sDriveId, sItemId, sSheet) {
            var that = this;
            this._setBusy(true);

            var oPayload = {
                siteId: sSiteId,
                driveId: sDriveId,
                itemId: sItemId,
                sheetName: sSheet
            };

            fetch(sEndpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oPayload)
            })
                .then(function (oResp) {
                    if (!oResp.ok) {
                        return oResp.text().then(function (sText) {
                            throw new Error(sText || "HTTP " + oResp.status);
                        });
                    }
                    return oResp.json();
                })
                .then(function (oResult) {
                    var sMsg = that._i18n("syncSuccess", [oResult.updated || 0]);
                    MessageToast.show(sMsg);
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("syncFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        // ──────────────────────────────────────────────
        //  Tables & Charts Display
        // ──────────────────────────────────────────────

        onShowTables: function () {
            var that = this;
            var sItemId = this._oAppModel.getProperty("/selectedItemId");
            var sSheet = this._oAppModel.getProperty("/selectedSheet");

            if (!sItemId || !sSheet) {
                return;
            }

            this._setBusy(true);
            this._graphService.getTables(sItemId, sSheet)
                .then(function (aTables) {
                    that._oAppModel.setProperty("/tables", aTables);
                    // Expand the structure panel
                    that.byId("panelStructure").setExpanded(true);
                    MessageToast.show(that._i18n("tablesLoaded", [aTables.length]));
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("loadTablesFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        onShowCharts: function () {
            var that = this;
            var sItemId = this._oAppModel.getProperty("/selectedItemId");
            var sSheet = this._oAppModel.getProperty("/selectedSheet");

            if (!sItemId || !sSheet) {
                return;
            }

            this._setBusy(true);
            this._graphService.getCharts(sItemId, sSheet)
                .then(function (aCharts) {
                    that._oAppModel.setProperty("/charts", aCharts);
                    that.byId("panelStructure").setExpanded(true);
                    MessageToast.show(that._i18n("chartsLoaded", [aCharts.length]));
                })
                .catch(function (oError) {
                    MessageBox.error(that._i18n("loadChartsFailed") + "\n" + oError.message);
                })
                .finally(function () {
                    that._setBusy(false);
                });
        },

        // ──────────────────────────────────────────────
        //  Helpers
        // ──────────────────────────────────────────────

        _setBusy: function (bBusy) {
            this._oAppModel.setProperty("/busy", bBusy);
        },

        _resetWorkbookState: function () {
            this._oAppModel.setProperty("/selectedItemId", "");
            this._oAppModel.setProperty("/selectedWorkbook", "");
            this._oAppModel.setProperty("/worksheets", []);
            this._oAppModel.setProperty("/selectedSheet", "");
            this._oAppModel.setProperty("/rangeData", []);
            this._oAppModel.setProperty("/columns", []);
            this._oAppModel.setProperty("/tables", []);
            this._oAppModel.setProperty("/charts", []);
            this._clearDynamicTable();
        },

        _i18n: function (sKey, aArgs) {
            var oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            return oBundle.getText(sKey, aArgs);
        }
    });
});
