// WebOS Launcher's settings. Copy this file to public/config.js (npm run dev does it for you) and edit it there.
window.LAUNCHER = {
	// Starting language: 'en' or 'it'. You can also switch on the TV: hold OK on any tile.
	language: 'en',

	// For the weather and to know when it gets dark. Right-click a spot on Google Maps to get its coordinates.
	place: {lat: 45.464, lon: 9.19},   // Milan

	// Your Jellyfin server, for example 'http://192.168.1.20:8096'. Empty = the row starts from the TV channels.
	jellyfin: '',

	// Names for the inputs, if you haven't renamed them on the TV. Example: {HDMI_1: 'PlayStation'}
	hdmi: {},

	// TV channels to show, by number, in this order. Example: [1, 2, 3, 5, 7]. Empty = the first ones on your TV.
	channels: [],

	// Extra apps, or different names for the ones found: {'the.app.id': 'Name'}
	apps: {},

	// Minutes without touching the remote before the clock on black, and before the panel turns off.
	idleMinutes: 1,
	offMinutes: 30,

	// Animated rain, snow, clouds and storms. Set to false if the TV struggles.
	effects: true
};
