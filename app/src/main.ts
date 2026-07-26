import './app.css'
import './lib/preferences/durationPrefs'
import './lib/preferences/glyphPrefs'
import './lib/preferences/shortcutPrefs'
import { mount } from 'svelte'
import App from './App.svelte'
import { initStudioTheme } from './lib/studio/studioTheme'

initStudioTheme()

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
