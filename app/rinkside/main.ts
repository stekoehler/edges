import '../src/app.css'
import { mount } from 'svelte'
import { initStorageBoot } from '../src/lib/document/storage/storageBoot'
import RinksideApp from './RinksideApp.svelte'

void initStorageBoot()

mount(RinksideApp, {
  target: document.getElementById('app')!,
})
