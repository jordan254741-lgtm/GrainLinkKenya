import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Marketplace from './pages/Marketplace.jsx'
import ListingDetail from './pages/ListingDetail.jsx'
import OrderFlow from './pages/OrderFlow.jsx'
import MyOrders from './pages/MyOrders.jsx'
import AddListing from './pages/AddListing.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Marketplace />} />
        <Route path="/listing/:listingId" element={<ListingDetail />} />
        <Route path="/order/:listingId" element={<OrderFlow />} />
        <Route path="/orders" element={<MyOrders />} />
        <Route path="/add" element={<AddListing />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
