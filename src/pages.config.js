import Landing from './pages/Landing';
import Changelog from './pages/Changelog';
import About from './pages/About';
import PressKit from './pages/PressKit';
import FanDashboard from './pages/FanDashboard';
import FanCommunity from './pages/FanCommunity';
import FanStore from './pages/FanStore';
import FanAirdrop from './pages/FanAirdrop';
import FanProfile from './pages/FanProfile';
import ArtistDashboard from './pages/ArtistDashboard';
import ArtistFanbase from './pages/ArtistFanbase';
import ArtistCommunity from './pages/ArtistCommunity';
import ArtistStore from './pages/ArtistStore';
import ArtistAirdrop from './pages/ArtistAirdrop';
import ArtistBookings from './pages/ArtistBookings';
import ArtistNFT from './pages/ArtistNFT';
import ArtistPlanner from './pages/ArtistPlanner';
import ArtistSettings from './pages/ArtistSettings';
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
    "ArtistDashboard": ArtistDashboard,
    "ArtistFanbase": ArtistFanbase,
    "ArtistCommunity": ArtistCommunity,
    "ArtistStore": ArtistStore,
    "ArtistAirdrop": ArtistAirdrop,
    "ArtistBookings": ArtistBookings,
    "ArtistNFT": ArtistNFT,
    "ArtistPlanner": ArtistPlanner,
    "ArtistSettings": ArtistSettings,
}

export const pagesConfig = {
    mainPage: "Landing",
    Pages: PAGES,
    Layout: __Layout,
};