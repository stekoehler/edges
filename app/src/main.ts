import './app.css'
import './lib/preferences/durationPrefs'
import './lib/preferences/glyphPrefs'
import './lib/preferences/shortcutPrefs'
import { mount } from 'svelte'
import Root from './Root.svelte'
import { initStorageBoot } from './lib/document/storage/storageBoot'
import { installGlobalErrorHandlers } from './lib/studio/appErrorState'
import { loadStudioConfig } from './lib/studio/studioConfig'
import { initStudioTheme } from './lib/studio/studioTheme'
import { initUiScaleFromPrefs } from './lib/studio/uiScalePrefs'

initStudioTheme()
initUiScaleFromPrefs(loadStudioConfig().uiScale ?? 'default')
installGlobalErrorHandlers()
void initStorageBoot()

const app = mount(Root, {
  target: document.getElementById('app')!,
})

export default app
