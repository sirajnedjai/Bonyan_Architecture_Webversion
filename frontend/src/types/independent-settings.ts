export type IndependentSettings = { timezone: string; currency: string };
export type IndependentSettingsResponse = { settings: IndependentSettings };
export type IndependentSettingsTimezoneOption = { value: string; label: string };
export type IndependentSettingsCurrency = { value: string; label: string; symbol: string };
export type IndependentSettingsOptionsResponse = { timezones: IndependentSettingsTimezoneOption[]; currency: IndependentSettingsCurrency };
export type IndependentSettingsUpdateInput = { timezone: string };
