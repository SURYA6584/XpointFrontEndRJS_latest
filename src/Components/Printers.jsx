import React, { useState, useEffect } from "react";
import XeroxCol from "../Images/Xerox(color).png";

const PrinterCard = ({ printer, printerDataStatus, jobdata, loading , shopId, onSubmitPrinterData  }) => {
    const [ipParts, setIpParts] = useState(printer.ipParts || ["", "", "", ""]);
  const [shopIdx, setShopIdx] = useState("");
  const [modelId, setModelId] = useState("");
  const [snmpV, setSnmpV] = useState(1);

  const [isEditable, setIsEditable] = useState(false);

  const storageKey = `printer_${shopId}_${printer.printerId}`;

  // Load from localStorage on first render
  useEffect(() => {
    const savedData = JSON.parse(localStorage.getItem(storageKey));
  
    if (savedData) {
  
      if (savedData.ipAddress) {
        setIpParts(savedData.ipAddress.split("."));
      }
  
   
      if (savedData.snmpV) {
        setSnmpV(savedData.snmpV);
      }
      
    }
  }, [storageKey]); // Run only once or if key changes
  


  

  const handleChange = (value, i) => {
    const updated = [...ipParts];
    updated[i] = value.replace(/\D/g, ""); // only numbers
    setIpParts(updated);
  };

  const handleToggle = () => {
    if (isEditable) {
      // On OK click → submit the IP and model data
      onSubmitPrinterData(printer.printerId, ipParts ,snmpV);
    }
    setIsEditable((prev) => !prev);
  };
  




  return (
    <div className="bg-white    rounded-xl shadow-md p-4 space-y-4 mt-12">
      {/* Row 1 */}
      <div className="flex items-center gap-2 bg-gray-50 p-2 rounded shadow w-full max-w-5xl">
        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium text-gray-700">IP Address:</label>
          <div className="flex items-center bg-white border border-gray-300 rounded shadow-inner w-fit h-7 px-2">
            {ipParts.map((part, i) => (
              <React.Fragment key={i}>
                <input
                  type="text"
                  value={part}
                  onChange={(e) => handleChange(e.target.value, i)}
                  maxLength={3}
                  disabled={!isEditable}
                  className="w-10 text-center outline-none border-none text-sm"
                  style={{ appearance: "textfield" }}
                />
                {i < 3 && <span className="text-gray-500 px-1">.</span>}
              </React.Fragment>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">


  {/* SNMP Version */}
  <label className="text-sm font-medium text-gray-700">SNMP Version:</label>
  <select
    value={snmpV}
    onChange={(e) => setSnmpV(e.target.value)}
    disabled={!isEditable}
    className="border px-2 py-1 rounded text-sm w-32 bg-white"
  >
    <option value="1">1</option>
    <option value="2">2</option>
    <option value="3">3</option>
  </select>
</div>


        <button
          onClick={handleToggle}
          className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition"
        >
          {isEditable ? "OK" : "Edit"}
        </button>
      </div>

      {/* Row 2 */}
      <div className="flex gap-6">
        {/* Column 1 */}
        <div className="flex items-start gap-4 w-1/2">
          <div className="w-32 h-32 flex items-center justify-center">
            <img
              src={XeroxCol}
              alt={printer.name}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col justify-center text-left space-y-1">
            <h3 className="text-sm font-semibold text-gray-800">
              {printer.model}
            </h3>
            <p className="text-xs font-medium">
              <span className="text-black">Status: </span>
              <span
                className={
                  printerDataStatus.PrinterStatus === "Online"
                    ? "text-[#0088cc]"
                    : "text-red-500"
                }
              >
                {printerDataStatus.PrinterStatus}
              </span>
            </p>
            <p className="text-xs font-medium">
              <span className="text-black">Printer Model: </span>
              <span className="text-[#0088cc]">
                {printerDataStatus.PrinterModel}
              </span>
            </p>
            <p className="text-xs font-medium">
              <span className="text-black">Driver: </span>
              <span className="text-[#0088cc]">
                {printerDataStatus.PrinterModel}
              </span>
            </p>
            <p className="text-xs font-medium">
              <span className="text-black">Toner Level: </span>
              <span className="text-[#0088cc]">
                {printerDataStatus.TonerLevels}
              </span>
            </p>
            <p className="text-xs font-medium">
              <span className="text-black">Paper Tray Capacity: </span>
              <span className="text-[#0088cc]">
                {printerDataStatus.PaperTrayCapacity}
              </span>
            </p>
          </div>
        </div>

        {/* Column 2 */}
        <div className="w-1/2">
          <div className="overflow-y-auto max-h-40 border border-gray-200 rounded-md shadow-inner">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-2 py-1">Job ID</th>
                  <th className="px-2 py-1">Document</th>
                  <th className="px-2 py-1">Pages</th>

                  <th className="px-2 py-1">Status</th>
                  
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={3} className="text-center text-gray-500 py-2">
                      Loading print jobs...
                    </td>
                  </tr>
                ) : (
                  jobdata.map((job) => (
                    <tr key={job.jobId} className="hover:bg-gray-50">
                      <td className="px-2 py-1">{job.jobId}</td>
                      <td className="px-2 py-1 truncate max-w-[100px]">
                        {job.document}
                      </td>
                      <td className="px-2 py-1">{job.totalPages}</td>

                      <td className="px-2 py-1 text-red-500">
                        {job.jobStatus || "Pending"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrinterCard;
