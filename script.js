/**********************************************************************
 * FEVER TRACKER
 * script.js
 **********************************************************************/


/**********************************************************************
 * CONFIGURATION
 **********************************************************************/

const CONFIG = {

    API_URL:
    "https://script.google.com/macros/s/AKfycbxplXY9f5CnmTqZ5lg_2roeTWFEgLRQAes6cbcI9LIbBaUwjkhn6J3s8j67iO8ZMI-0hg/exec",

    // AUTO_REFRESH:30000,

    TEMP_UNIT:"F"

};



/**********************************************************************
 * APPLICATION STATE
 **********************************************************************/

const APP={

    dashboard:null,

    episodes:[],

    chart:null,

    theme:"light"

};




/**********************************************************************
 * DOM
 **********************************************************************/

const DOM={

    loading:

        document.getElementById("loadingOverlay"),

    toast:

        document.getElementById("toast"),

    connection:

        document.getElementById("connectionStatus"),

    themeButton:

        document.getElementById("themeToggle"),

    tempDate:

        document.getElementById("tempDate"),

    tempTime:

        document.getElementById("tempTime"),

    medDate:

        document.getElementById("medDate"),

    medTime:

        document.getElementById("medTime"),

    addTemp:

        document.getElementById("addTempBtn"),

    addMedicine:

        document.getElementById("addMedicineBtn"),

    tempNow:

        document.getElementById("tempNowBtn"),

    medNow:

        document.getElementById("medNowBtn")

};





/**********************************************************************
 * LOADING
 **********************************************************************/

function showLoading(){

    DOM.loading.classList.remove("hidden");

}



function hideLoading(){

    DOM.loading.classList.add("hidden");

}




/**********************************************************************
 * TOAST
 **********************************************************************/

function toast(message){

    DOM.toast.innerHTML="✔ "+message;

    DOM.toast.classList.remove("hidden");

    setTimeout(function(){

        DOM.toast.classList.add("hidden");

    },2500);

}




/**********************************************************************
 * CONNECTION
 **********************************************************************/

function setConnected(){

    DOM.connection.innerHTML="🟢 Connected";

}



function setDisconnected(){

    DOM.connection.innerHTML="🔴 Offline";

}




/**********************************************************************
 * DATE HELPERS
 **********************************************************************/

function nowDate(){

    return new Date().toISOString().substring(0,10);

}



function nowTime(){

    const d=new Date();

    return d.toTimeString().substring(0,5);

}




/**********************************************************************
 * NOW BUTTONS
 **********************************************************************/

DOM.tempNow.onclick=function(){

    DOM.tempDate.value=nowDate();

    DOM.tempTime.value=nowTime();

};



DOM.medNow.onclick=function(){

    DOM.medDate.value=nowDate();

    DOM.medTime.value=nowTime();

};





/**********************************************************************
 * THEME
 **********************************************************************/

function loadTheme(){

    const saved=

        localStorage.getItem("theme");

    if(saved){

        APP.theme=saved;

    }

    document.body.dataset.theme=APP.theme;

}



DOM.themeButton.onclick=function(){

    APP.theme=

        APP.theme==="light"

        ?"dark"

        :"light";

    document.body.dataset.theme=

        APP.theme;

    localStorage.setItem(

        "theme",

        APP.theme

    );

};






/**********************************************************************
 * FETCH DASHBOARD
 **********************************************************************/

async function loadDashboard(){

    showLoading();

    try{

        const response=

            await fetch(

                CONFIG.API_URL+

                "?action=dashboard"

            );

        const data=

            await response.json();

        APP.dashboard=data;

        setConnected();

    }

    catch(ex){

        console.error(ex);

        setDisconnected();

        toast("Unable to reach server");

    }

    finally{

        hideLoading();

    }

}





/**********************************************************************
 * INITIALIZE
 **********************************************************************/

/* window.onload=async function(){

    loadTheme();

    DOM.tempNow.click();

    DOM.medNow.click();

    await loadDashboard();

}; */

/**********************************************************************
 * LOAD EPISODES
 **********************************************************************/

async function loadEpisodes(){

    try{

        const response =
            await fetch(
                CONFIG.API_URL + "?action=episodes"
            );

        const json =
            await response.json();

        if(!json.success){

            toast("Unable to load episodes");

            return;

        }

        APP.episodes = json.data;

        populateEpisodeDropdown();

    }

    catch(ex){

        console.error(ex);

    }

}




/**********************************************************************
 * POPULATE EPISODE DROPDOWN
 **********************************************************************/

function populateEpisodeDropdown(){

    const ddl =
        document.getElementById("episodeSelect");

    ddl.innerHTML = "";

    APP.episodes.forEach(function(ep){

        const option =
            document.createElement("option");

        option.value = ep.episodeId;

        option.textContent =
            ep.episodeName +
            " (" +
            ep.status +
            ")";

        ddl.appendChild(option);

    });

}




/**********************************************************************
 * SUMMARY
 **********************************************************************/

function renderSummary(){

    if(!APP.dashboard.success)
        return;

    const s =
        APP.dashboard.data.summary;

    document.getElementById("highestTemp").innerHTML =
        s.highest ?
        s.highest.temperature + "°F"
        : "--";

    document.getElementById("highestTime").innerHTML =
        s.highest ?
        formatDateTime(s.highest.dateTime)
        : "";



    document.getElementById("lowestTemp").innerHTML =
        s.lowest ?
        s.lowest.temperature + "°F"
        : "--";

    document.getElementById("lowestTime").innerHTML =
        s.lowest ?
        formatDateTime(s.lowest.dateTime)
        : "";



    document.getElementById("latestTemp").innerHTML =
        s.latest ?
        s.latest.temperature + "°F"
        : "--";

    document.getElementById("latestTime").innerHTML =
        s.latest ?
        formatDateTime(s.latest.dateTime)
        : "";



    document.getElementById("readingCount").innerHTML =
        s.totalReadings;



    document.getElementById("medicineCount").innerHTML =
        s.medicineCount;



    document.getElementById("lastMedicine").innerHTML =
        s.lastMedicine || "--";



    document.getElementById("lastMedicineTime").innerHTML =
        s.lastMedicineTime ?
        formatDateTime(s.lastMedicineTime)
        : "";

}




/**********************************************************************
 * RECENT ACTIVITY
 **********************************************************************/

function renderActivity(){

    const container =
        document.getElementById("activityContainer");

    container.innerHTML = "";

    APP.dashboard.data.activity.forEach(function(item){

        const card =
            document.createElement("div");

        card.className =
            "activity-item";

        card.innerHTML =

        `
            <div class="activity-time">
                ${formatDateTime(item.dateTime)}
            </div>

            <div class="activity-text">

                ${
                    item.type==="TEMP"

                    ?

                    "🌡 " + item.temperature + "°F"

                    :

                    "💊 " + item.medicine +
                    "<br><small>" +
                    item.dose +
                    "</small>"

                }

            </div>

        `;

        container.appendChild(card);

    });

}




/**********************************************************************
 * TABLE
 **********************************************************************/

function renderTable(){

    const tbody =
        document.getElementById("tableBody");

    tbody.innerHTML = "";

    APP.dashboard.data.table.forEach(function(row,index){

        const tr =
            document.createElement("tr");

        tr.innerHTML =

        `
            <td>${index+1}</td>

            <td>${formatDate(row.dateTime)}</td>

            <td>${formatTime(row.dateTime)}</td>

            <td>${row.type}</td>

            <td>

                ${
                    row.temperature
                    ?
                    row.temperature + "°F"
                    :
                    "-"
                }

            </td>

            <td>${row.medicine || "-"}</td>

            <td>${row.dose || "-"}</td>

            <td>

                <button
                    onclick="deleteRecord('${row.id}')">

                    🗑

                </button>

            </td>

        `;

        tbody.appendChild(tr);

    });

}




/**********************************************************************
 * DATE FORMATTING
 **********************************************************************/

function formatDateTime(value){

    const d =
        new Date(value);

    return d.toLocaleString();

}



function formatDate(value){

    const d =
        new Date(value);

    return d.toLocaleDateString();

}



function formatTime(value){

    const d =
        new Date(value);

    return d.toLocaleTimeString([],{

        hour:'2-digit',

        minute:'2-digit'

    });

}




/**********************************************************************
 * REFRESH UI
 **********************************************************************/

function refreshDashboard(){

    renderSummary();

    renderActivity();

    renderTable();

}




/**********************************************************************
 * RELOAD EVERYTHING
 **********************************************************************/

async function reload(){

    await loadDashboard();

    await loadEpisodes();

    refreshDashboard();

}




/**********************************************************************
 * START APPLICATION
 **********************************************************************/

window.onload = async function(){

    loadTheme();

    DOM.tempNow.click();

    DOM.medNow.click();

    await reload();

};


/**********************************************************************
 * API POST
 **********************************************************************/

async function postAPI(payload){

    showLoading();

    try{

        const response = await fetch(CONFIG.API_URL,{

            method:"POST",

            body:JSON.stringify(payload)

        });

        const json = await response.json();

        hideLoading();

        return json;

    }
    catch(ex){

        hideLoading();

        console.error(ex);

        toast("Connection Error");

        return null;

    }

}

/**********************************************************************
 * API POST
 **********************************************************************/

/* async function postAPI(payload){

    showLoading();

    try{

        const response = await fetch(CONFIG.API_URL,{

            method:"POST",

            headers:{
                "Content-Type":"application/json"
            },

            body:JSON.stringify(payload)

        });

        const json = await response.json();

        hideLoading();

        return json;

    }
    catch(ex){

        hideLoading();

        console.error(ex);

        toast("Connection Error");

        return null;

    }

} */




/**********************************************************************
 * ADD TEMPERATURE
 **********************************************************************/

DOM.addTemp.onclick = async function(){

    const temperature =
        document.getElementById("temperature").value;

    if(temperature==""){

        toast("Enter temperature");

        return;

    }

    const date =
        DOM.tempDate.value;

    const time =
        DOM.tempTime.value;

    const result =
        await postAPI({

            action:"addTemperature",

            dateTime:date+" "+time,

            temperature:parseFloat(temperature)

        });

    if(result && result.success){

        toast("Temperature Saved");

        document.getElementById("temperature").value="";

        reload();

    }

};





/**********************************************************************
 * ADD MEDICINE
 **********************************************************************/

DOM.addMedicine.onclick = async function(){

    const medicine =
        document.getElementById("medicineName").value;

    const dose =
        document.getElementById("medicineDose").value;

    const date =
        DOM.medDate.value;

    const time =
        DOM.medTime.value;

    const result =
        await postAPI({

            action:"addMedicine",

            dateTime:date+" "+time,

            medicine:medicine,

            dose:dose

        });

    if(result && result.success){

        toast("Medicine Saved");

        reload();

    }

};





/**********************************************************************
 * DELETE RECORD
 **********************************************************************/

let DELETE_ID = "";



function deleteRecord(id){

    DELETE_ID=id;

    document
        .getElementById("deleteModal")
        .classList
        .remove("hidden");

}




document
.getElementById("cancelDelete")
.onclick=function(){

    document
        .getElementById("deleteModal")
        .classList
        .add("hidden");

};





document
.getElementById("confirmDelete")
.onclick=async function(){

    document
        .getElementById("deleteModal")
        .classList
        .add("hidden");

    const result =
        await postAPI({

            action:"deleteEntry",

            id:DELETE_ID

        });

    if(result && result.success){

        toast("Entry Deleted");

        reload();

    }

};





/**********************************************************************
 * NEW EPISODE
 **********************************************************************/

document
.getElementById("newEpisodeBtn")
.onclick=function(){

    document
        .getElementById("newEpisodeModal")
        .classList
        .remove("hidden");

};




document
.getElementById("cancelEpisode")
.onclick=function(){

    document
        .getElementById("newEpisodeModal")
        .classList
        .add("hidden");

};





document
.getElementById("createEpisode")
.onclick=async function(){

    const name =
        document
        .getElementById("episodeName")
        .value;

    if(name==""){

        toast("Enter episode name");

        return;

    }

    const result =
        await postAPI({

            action:"createEpisode",

            episodeName:name,

            startDate:new Date().toISOString()

        });

    if(result && result.success){

        document
            .getElementById("newEpisodeModal")
            .classList
            .add("hidden");

        toast("Episode Created");

        reload();

    }

};





/**********************************************************************
 * END EPISODE
 **********************************************************************/

document
.getElementById("endEpisodeBtn")
.onclick=function(){

    document
        .getElementById("endEpisodeModal")
        .classList
        .remove("hidden");

};





document
.getElementById("cancelEndEpisode")
.onclick=function(){

    document
        .getElementById("endEpisodeModal")
        .classList
        .add("hidden");

};





document
.getElementById("confirmEndEpisode")
.onclick=async function(){

    const episode =
        APP.dashboard.data.activeEpisode;

    const result =
        await postAPI({

            action:"endEpisode",

            episodeId:episode.id,

            endDate:new Date().toISOString()

        });

    if(result && result.success){

        document
            .getElementById("endEpisodeModal")
            .classList
            .add("hidden");

        toast("Episode Completed");

        reload();

    }

};





/**********************************************************************
 * EPISODE CHANGE
 **********************************************************************/

document
.getElementById("episodeSelect")
.onchange=function(){

    reload();

};

/**********************************************************************
 * CHART
 **********************************************************************/

function renderChart(){

    if(!APP.dashboard.success) return;

    const graph = APP.dashboard.data.graph || [];

    const labels = [];
    const tempData = [];
    const medicinePoints = [];

    graph.forEach(function(item){

        const dt = new Date(item.dateTime);

        labels.push(dt);

        if(item.type==="TEMP"){

            tempData.push(item.temperature);
            medicinePoints.push(null);

        }else{

            tempData.push(null);

            medicinePoints.push({
                x:dt,
                y:104.5,
                medicine:item.medicine,
                dose:item.dose
            });

        }

    });


    const canvas = document.getElementById("temperatureChart");

    if(APP.chart){

        APP.chart.destroy();

    }


    const ctx = canvas.getContext("2d");


    const feverBands={

        id:"feverBands",

        beforeDraw(chart){

            const y=chart.scales.y;
            const x=chart.scales.x;

            const c=chart.ctx;

            c.save();

            function band(from,to,color){

                c.fillStyle=color;

                c.fillRect(

                    x.left,

                    y.getPixelForValue(to),

                    x.right-x.left,

                    y.getPixelForValue(from)-y.getPixelForValue(to)

                );

            }

            band(99.5,97.0,"#eaf8ea");
            band(103.0,99.5,"#fff7cc");
            band(106.5,103.0,"#ffd9d9");

            c.restore();

        }

    };


    APP.chart=new Chart(ctx,{

        type:"line",

        data:{

            labels:labels,

            datasets:[

                {

                    label:"Temperature",

                    data:tempData,

                    borderColor:"#0066ff",

                    backgroundColor:"#0066ff",

                    borderWidth:3,

                    tension:.25,

                    spanGaps:true,

                    pointRadius:5,

                    pointHoverRadius:7

                },

                {

                    type:"scatter",

                    label:"Medicine",

                    data:medicinePoints.filter(x=>x),

                    pointRadius:8,

                    pointHoverRadius:10,

                    backgroundColor:"#16a34a",

                    borderColor:"#16a34a",

                    showLine:false

                }

            ]

        },

        options:{

            responsive:true,

            maintainAspectRatio:false,

            interaction:{

                intersect:false,

                mode:"nearest"

            },

            plugins:{

                legend:{

                    position:"top"

                },

                tooltip:{

                    callbacks:{

                        label:function(context){

                            const raw=context.raw;

                            if(raw && raw.medicine){

                                return raw.medicine+" ("+raw.dose+")";

                            }

                            return context.formattedValue+" °F";

                        }

                    }

                }

            },

            scales:{

                x:{

                    type:"time",

                    time:{

                        unit:"hour",

                        displayFormats:{

                            hour:"HH:mm"

                        }

                    }

                },

                y:{

                    min:97,

                    max:106,

                    title:{

                        display:true,

                        text:"Temperature °F"

                    }

                }

            }

        },

        plugins:[feverBands]

    });



    const width=Math.max(

        graph.length*90,

        document.querySelector(".graph-wrapper").offsetWidth

    );

    canvas.style.width=width+"px";

}




/**********************************************************************
 * LAST SYNC
 **********************************************************************/

function updateLastSync(){

    document.getElementById("lastSync").innerHTML=

        new Date().toLocaleTimeString();

}




/**********************************************************************
 * MEDICINE MEMORY
 **********************************************************************/

function updateMedicineHistory(){

    const list=document.getElementById("medicineList");

    list.innerHTML="";

    const found=[];

    APP.dashboard.data.table.forEach(function(r){

        if(r.medicine && !found.includes(r.medicine)){

            found.push(r.medicine);

            const o=document.createElement("option");

            o.value=r.medicine;

            list.appendChild(o);

        }

    });

}




/**********************************************************************
 * GRAPH RESET
 **********************************************************************/

document.getElementById("zoomReset").onclick=function(){

    if(APP.chart && APP.chart.resetZoom){

        APP.chart.resetZoom();

    }

};




/**********************************************************************
 * FINAL REFRESH
 **********************************************************************/

const OLD_REFRESH=refreshDashboard;

refreshDashboard=function(){

    OLD_REFRESH();

    renderChart();

    updateMedicineHistory();

    updateLastSync();

};




/**********************************************************************
 * END
 **********************************************************************/