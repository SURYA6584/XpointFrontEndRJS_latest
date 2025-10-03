import { Route, Routes , Navigate } from 'react-router-dom';
import UserRegistration from './Components/UserRegister';
import SignIn from './Components/SignIn';
import UserHomePage from './Components/UsreHomePage';
import ShopHomePage from './Components/ShopHomePage';
import ShopRegistration from './Components/ShopRegister';
import PdfGridView from './Components/PDFGrid';
import PrintStatus from './Components/PrintStatus';
import PrintViewContainer from './Components/PrintViewContainer';
import PrintPreview from './Components/PrintPreview';
import ShopSignIn from './Components/ShopSignIn';


// import WebCheck from './Components/WebCheck';

function App() {

  

  return (
    <>
      <Routes>
        {/* Main SignIn page with toggle for User and Shop Owner */}

        {/* User Registration page */}
          <Route path="/" element={<ShopSignIn />} />

        <Route path="/userregister" element={<UserRegistration />} />
        <Route path="/shopregister" element={<ShopRegistration/>} />

        <Route  path="/shopHome" element={<ShopHomePage/>}/>
        <Route  path="/PDFViewerContainer" element={<PrintViewContainer/>}/>

        <Route path="/Print_status" element={<PrintStatus/>} />

        {/* Home page */}
        <Route path="/userhome" element={<UserHomePage/>} />
     
      </Routes>
    </>

  );
}

export default App;
