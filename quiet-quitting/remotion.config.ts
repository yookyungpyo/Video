import { Config } from "@remotion/cli/config";

// the film's media live in assets/ (scenes, audio, fonts, fx) instead of public/
Config.setPublicDir("./assets");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(96);
