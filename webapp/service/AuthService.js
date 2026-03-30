sap.ui.define([
    "sap/ui/base/Object"
], function (BaseObject) {
    "use strict";

    var _instance = null;

    /**
     * AuthService — wraps MSAL.js for Microsoft Entra ID (Azure AD) authentication.
     */
    var AuthService = BaseObject.extend("sapui5.excelgraph.service.AuthService", {

        constructor: function (oConfig) {
            BaseObject.call(this);

            this._msalConfig = {
                auth: {
                    clientId: oConfig.clientId,
                    authority: "https://login.microsoftonline.com/" + oConfig.tenantId,
                    redirectUri: oConfig.redirectUri
                },
                cache: {
                    cacheLocation: "sessionStorage",
                    storeAuthStateInCookie: false
                }
            };

            this._scopes = oConfig.scopes || ["Files.ReadWrite", "Sites.ReadWrite.All"];

            // eslint-disable-next-line no-undef
            this._msalInstance = new msal.PublicClientApplication(this._msalConfig);
            this._account = null;

            this._initAccount();
        },

        _initAccount: function () {
            var aAccounts = this._msalInstance.getAllAccounts();
            if (aAccounts.length > 0) {
                this._account = aAccounts[0];
                this._msalInstance.setActiveAccount(this._account);
            }
        },

        /**
         * Interactive login via popup.
         * @returns {Promise<object>} The authentication result.
         */
        login: function () {
            var that = this;
            var oRequest = {
                scopes: this._scopes,
                prompt: "select_account"
            };

            return this._msalInstance.loginPopup(oRequest).then(function (oResponse) {
                that._account = oResponse.account;
                that._msalInstance.setActiveAccount(that._account);
                return oResponse;
            });
        },

        /**
         * Logout the current user.
         */
        logout: function () {
            if (this._account) {
                this._msalInstance.logoutPopup({
                    account: this._account
                });
                this._account = null;
            }
        },

        /**
         * Acquire an access token silently, falling back to popup if needed.
         * @returns {Promise<string>} The access token.
         */
        getAccessToken: function () {
            if (!this._account) {
                return Promise.reject(new Error("No active account. Please log in first."));
            }

            var oRequest = {
                scopes: this._scopes,
                account: this._account
            };

            var that = this;
            return this._msalInstance.acquireTokenSilent(oRequest).then(function (oResponse) {
                return oResponse.accessToken;
            }).catch(function () {
                // Silent acquisition failed — fall back to interactive popup
                return that._msalInstance.acquireTokenPopup(oRequest).then(function (oResponse) {
                    return oResponse.accessToken;
                });
            });
        },

        /**
         * Check if a user is currently authenticated.
         * @returns {boolean}
         */
        isAuthenticated: function () {
            return !!this._account;
        },

        /**
         * Get the active user account info.
         * @returns {object|null}
         */
        getAccount: function () {
            return this._account;
        }
    });

    /**
     * Singleton accessor.
     * @param {object} [oConfig] Configuration (required on first call).
     * @returns {AuthService}
     */
    AuthService.getInstance = function (oConfig) {
        if (!_instance && oConfig) {
            _instance = new AuthService(oConfig);
        }
        return _instance;
    };

    return AuthService;
});
