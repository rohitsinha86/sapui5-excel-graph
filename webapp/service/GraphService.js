sap.ui.define([
    "sap/ui/base/Object",
    "sapui5/excelgraph/service/AuthService"
], function (BaseObject, AuthService) {
    "use strict";

    var GRAPH_BASE = "https://graph.microsoft.com/v1.0";

    /**
     * GraphService — handles all Microsoft Graph API calls for SharePoint & Excel workbooks.
     */
    var GraphService = BaseObject.extend("sapui5.excelgraph.service.GraphService", {

        constructor: function () {
            BaseObject.call(this);
            this._authService = AuthService.getInstance();
            this._sessionId = null;
            this._siteId = null;
            this._driveId = null;
        },

        // ──────────────────────────────────────────────
        //  Internal HTTP helpers
        // ──────────────────────────────────────────────

        /**
         * Generic Graph API call with auth header and optional session header.
         */
        _callGraph: function (sMethod, sUrl, oBody) {
            var that = this;
            return this._authService.getAccessToken().then(function (sToken) {
                var oHeaders = {
                    "Authorization": "Bearer " + sToken,
                    "Content-Type": "application/json"
                };

                if (that._sessionId) {
                    oHeaders["workbook-session-id"] = that._sessionId;
                }

                var oInit = {
                    method: sMethod,
                    headers: oHeaders
                };

                if (oBody) {
                    oInit.body = JSON.stringify(oBody);
                }

                return fetch(sUrl, oInit).then(function (oResp) {
                    if (!oResp.ok) {
                        return oResp.json().then(function (oErr) {
                            throw new Error(
                                (oErr.error && oErr.error.message) ||
                                "Graph API error: " + oResp.status
                            );
                        });
                    }
                    if (oResp.status === 204) {
                        return null;
                    }
                    return oResp.json();
                });
            });
        },

        // ──────────────────────────────────────────────
        //  SharePoint Navigation
        // ──────────────────────────────────────────────

        /**
         * Resolve the SharePoint Site ID from hostname and site path.
         * @param {string} sHostname e.g. "contoso.sharepoint.com"
         * @param {string} sSitePath e.g. "/sites/MySite"
         * @returns {Promise<string>} siteId
         */
        getSiteId: function (sHostname, sSitePath) {
            var that = this;
            var sUrl = GRAPH_BASE + "/sites/" + encodeURIComponent(sHostname) + ":" + sSitePath;
            return this._callGraph("GET", sUrl).then(function (oData) {
                that._siteId = oData.id;
                return oData.id;
            });
        },

        /**
         * List drives (document libraries) for the resolved site.
         * @returns {Promise<Array>}
         */
        getDrives: function () {
            var sUrl = GRAPH_BASE + "/sites/" + this._siteId + "/drives";
            return this._callGraph("GET", sUrl).then(function (oData) {
                return oData.value;
            });
        },

        /**
         * Set the active drive and return its info.
         * @param {string} sDriveId
         */
        setDriveId: function (sDriveId) {
            this._driveId = sDriveId;
        },

        /**
         * List items in the root of the current drive (filters for .xlsx files).
         * @returns {Promise<Array>}
         */
        listWorkbooks: function () {
            var sUrl = GRAPH_BASE + "/sites/" + this._siteId +
                "/drives/" + this._driveId + "/root/children";
            return this._callGraph("GET", sUrl).then(function (oData) {
                return oData.value.filter(function (oItem) {
                    return oItem.name && oItem.name.toLowerCase().endsWith(".xlsx");
                });
            });
        },

        // ──────────────────────────────────────────────
        //  Workbook Session Management
        // ──────────────────────────────────────────────

        /**
         * Build the workbook base URL for a specific DriveItem.
         * @param {string} sItemId
         * @returns {string}
         */
        _workbookUrl: function (sItemId) {
            return GRAPH_BASE + "/sites/" + this._siteId +
                "/drives/" + this._driveId +
                "/items/" + sItemId + "/workbook";
        },

        /**
         * Create a persistent workbook session for the given item.
         * @param {string} sItemId
         * @returns {Promise<string>} sessionId
         */
        createSession: function (sItemId) {
            var that = this;
            var sUrl = this._workbookUrl(sItemId) + "/createSession";
            return this._callGraph("POST", sUrl, { persistChanges: true }).then(function (oData) {
                that._sessionId = oData.id;
                return oData.id;
            });
        },

        /**
         * Close the current workbook session.
         * @param {string} sItemId
         * @returns {Promise}
         */
        closeSession: function (sItemId) {
            if (!this._sessionId) {
                return Promise.resolve();
            }
            var sUrl = this._workbookUrl(sItemId) + "/closeSession";
            var that = this;
            return this._callGraph("POST", sUrl).then(function () {
                that._sessionId = null;
            });
        },

        // ──────────────────────────────────────────────
        //  Excel Read Operations
        // ──────────────────────────────────────────────

        /**
         * List all worksheets in the workbook.
         * @param {string} sItemId
         * @returns {Promise<Array>}
         */
        getWorksheets: function (sItemId) {
            var sUrl = this._workbookUrl(sItemId) + "/worksheets";
            return this._callGraph("GET", sUrl).then(function (oData) {
                return oData.value;
            });
        },

        /**
         * Read data from a specific range in a worksheet.
         * @param {string} sItemId
         * @param {string} sSheetName
         * @param {string} sRange e.g. "A1:Z500"
         * @returns {Promise<object>} Range data including values, text, formulas
         */
        readRange: function (sItemId, sSheetName, sRange) {
            var sUrl = this._workbookUrl(sItemId) +
                "/worksheets/" + encodeURIComponent(sSheetName) +
                "/range(address='" + encodeURIComponent(sRange) + "')";
            return this._callGraph("GET", sUrl);
        },

        /**
         * List tables in a worksheet.
         * @param {string} sItemId
         * @param {string} sSheetName
         * @returns {Promise<Array>}
         */
        getTables: function (sItemId, sSheetName) {
            var sUrl = this._workbookUrl(sItemId) +
                "/worksheets/" + encodeURIComponent(sSheetName) + "/tables";
            return this._callGraph("GET", sUrl).then(function (oData) {
                return oData.value;
            });
        },

        /**
         * List charts in a worksheet.
         * @param {string} sItemId
         * @param {string} sSheetName
         * @returns {Promise<Array>}
         */
        getCharts: function (sItemId, sSheetName) {
            var sUrl = this._workbookUrl(sItemId) +
                "/worksheets/" + encodeURIComponent(sSheetName) + "/charts";
            return this._callGraph("GET", sUrl).then(function (oData) {
                return oData.value;
            });
        },

        // ──────────────────────────────────────────────
        //  Excel Write Operations
        // ──────────────────────────────────────────────

        /**
         * Update data in a specific range.
         * @param {string} sItemId
         * @param {string} sSheetName
         * @param {string} sRange e.g. "A1:C3"
         * @param {Array<Array>} aValues 2D array of values
         * @returns {Promise<object>} Updated range data
         */
        updateRange: function (sItemId, sSheetName, sRange, aValues) {
            var sUrl = this._workbookUrl(sItemId) +
                "/worksheets/" + encodeURIComponent(sSheetName) +
                "/range(address='" + encodeURIComponent(sRange) + "')";
            return this._callGraph("PATCH", sUrl, { values: aValues });
        }
    });

    return GraphService;
});
