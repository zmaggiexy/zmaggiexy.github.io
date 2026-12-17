import {defineConfig} from 'astro/config'
export default defineConfig({output:'static',build:{inlineStylesheets:'always'},compressHTML:false,devToolbar:{enabled:false}})
