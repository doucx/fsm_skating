import { render } from 'preact';
import { App } from './App';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './style.css';

render(<App />, document.getElementById('app')!);
