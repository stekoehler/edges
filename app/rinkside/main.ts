import '../src/app.css'
import { mount } from 'svelte'
import RinksideApp from './RinksideApp.svelte'

mount(RinksideApp, {
  target: document.getElementById('app')!,
})
