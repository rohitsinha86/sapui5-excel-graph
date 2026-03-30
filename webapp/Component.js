sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel",
    "sapui5/excelgraph/service/AuthService"
], function (UIComponent, JSONModel, AuthService) {
    "use strict";

    return UIComponent.extend("sapui5.excelgraph.Component", {

        metadata: {
            manifest: "json"
        },

        init: function () {
            // Call the base component's init
            UIComponent.prototype.init.apply(this, arguments);

            // Initialize AuthService singleton with config
            var oConfigModel = this.getModel("config");
            oConfigModel.attachRequestCompleted(function () {
                var oConfig = oConfigModel.getData();
                AuthService.getInstance({
                    clientId: oConfig.azure.clientId,
                    tenantId: oConfig.azure.tenantId,
                    redirectUri: oConfig.azure.redirectUri,
                    scopes: oConfig.graph.scopes
                });
            });

            // App state model
            var oAppModel = new JSONModel({
                isLoggedIn: false,
                userName: "",
                siteId: "",
                driveId: "",
                selectedItemId: "",
                selectedWorkbook: "",
                worksheets: [],
                selectedSheet: "",
                rangeData: [],
                columns: [],
                tables: [],
                charts: [],
                drives: [],
                workbooks: [],
                range: "A1:Z500",
                busy: false
            });
            this.setModel(oAppModel, "app");

            // Initialize the router
            this.getRouter().initialize();
        },

        getContentDensityClass: function () {
            if (!this._sContentDensityClass) {
                if (!sap.ui.Device.support.touch) {
                    this._sContentDensityClass = "sapUiSizeCompact";
                } else {
                    this._sContentDensityClass = "sapUiSizeCozy";
                }
            }
            return this._sContentDensityClass;
        }
    });
});
