import Landing from './pages/Landing';
import Changelog from './pages/Changelog';
import About from './pages/About';
import PressKit from './pages/PressKit';
import FanDashboard from './pages/FanDashboard';
import FanCommunity from './pages/FanCommunity';
import FanStore from './pages/FanStore';
import FanAirdrop from './pages/FanAirdrop';
import FanProfile from './pages/FanProfile';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Landing": Landing,
    "Changelog": Changelog,
    "About": About,
    "PressKit": PressKit,
    "FanDashboard": FanDashboard,
    "FanCommunity": FanCommunity,
    "FanStore": FanStore,
    "FanAirdrop": FanAirdrop,
    "FanProfile": FanProfile,
}

export const pagesConfig = {
    mainPage: "Landing",
    Pages: PAGES,
    Layout: __Layout,
};