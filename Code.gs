/**********************************************************************
 * FEVER TRACKER BACKEND
 * Google Apps Script
 *
 * Spreadsheet:
 *   Sheet 1 : episodes
 *   Sheet 2 : data
 **********************************************************************/


const EPISODE_SHEET = "episodes";
const DATA_SHEET = "data";



/**********************************************************************
 * GET REQUEST
 **********************************************************************/
function doGet(e) {

  const action = (e.parameter.action || "").trim();

  switch (action) {

    case "dashboard":
      return jsonResponse(getDashboard());

    case "episodes":
      return jsonResponse(getEpisodes());

    default:

      return jsonResponse({

        success:false,
        message:"Unknown GET action."

      });

  }

}




/**********************************************************************
 * POST REQUEST
 **********************************************************************/
function doPost(e) {

  const request = JSON.parse(e.postData.contents);

  switch(request.action){

    case "addTemperature":

      return jsonResponse(

        addTemperature(request)

      );


    case "addMedicine":

      return jsonResponse(

        addMedicine(request)

      );


    case "deleteEntry":

      return jsonResponse(

        deleteEntry(request)

      );


    case "createEpisode":

      return jsonResponse(

        createEpisode(request)

      );


    case "endEpisode":

      return jsonResponse(

        endEpisode(request)

      );


    default:

      return jsonResponse({

        success:false,

        message:"Unknown POST action."

      });

  }

}




/**********************************************************************
 * RETURN JSON
 **********************************************************************/
function jsonResponse(obj){

  return ContentService

        .createTextOutput(

            JSON.stringify(obj)

        )

        .setMimeType(

            ContentService.MimeType.JSON

        );

}




/**********************************************************************
 * GET SHEETS
 **********************************************************************/
function getEpisodeSheet(){

    return SpreadsheetApp
            .getActiveSpreadsheet()
            .getSheetByName(EPISODE_SHEET);

}



function getDataSheet(){

    return SpreadsheetApp
            .getActiveSpreadsheet()
            .getSheetByName(DATA_SHEET);

}




/**********************************************************************
 * NEXT ID
 *
 * TMP000001
 * TMP000002
 *
 * MED000001
 * MED000002
 **********************************************************************/
function generateNextId(prefix){

    const sheet = getDataSheet();

    const values = sheet.getDataRange().getValues();

    let max = 0;

    for(let i=1;i<values.length;i++){

        const id = values[i][0];

        if(!id) continue;

        if(id.startsWith(prefix)){

            const number =
                parseInt(
                    id.replace(prefix,"")
                );

            if(number>max)
                max=number;

        }

    }

    max++;

    return prefix +

           Utilities.formatString(
               "%06d",
               max
           );

}




/**********************************************************************
 * ACTIVE EPISODE
 **********************************************************************/
function getActiveEpisode(){

    const sheet = getEpisodeSheet();

    const values =
        sheet.getDataRange().getValues();

    for(let i=1;i<values.length;i++){

        if(values[i][4]=="Active"){

            return{

                id:values[i][0],

                name:values[i][1],

                start:values[i][2],

                end:values[i][3]

            };

        }

    }

    return null;

}




/**********************************************************************
 * FORMAT DATE
 **********************************************************************/
function formatDate(date){

    return Utilities.formatDate(

        new Date(date),

        Session.getScriptTimeZone(),

        "yyyy-MM-dd HH:mm"

    );

}




/**********************************************************************
 * SUCCESS
 **********************************************************************/
function ok(data){

    return{

        success:true,

        data:data

    };

}




/**********************************************************************
 * ERROR
 **********************************************************************/
function fail(message){

    return{

        success:false,

        message:message

    };

}

/**********************************************************************
 * GET EPISODES
 **********************************************************************/
function getEpisodes() {

  const sheet = getEpisodeSheet();

  const values = sheet.getDataRange().getValues();

  let episodes = [];

  for (let i = 1; i < values.length; i++) {

    episodes.push({

      episodeId: values[i][0],

      episodeName: values[i][1],

      startDate: values[i][2],

      endDate: values[i][3],

      status: values[i][4]

    });

  }

  return ok(episodes);

}





/**********************************************************************
 * DASHBOARD
 **********************************************************************/
function getDashboard() {

  const activeEpisode = getActiveEpisode();

  if (!activeEpisode) {

    return fail("No active episode found.");

  }

  const sheet = getDataSheet();

  const values = sheet.getDataRange().getValues();

  let entries = [];

  let highest = null;
  let lowest = null;
  let latest = null;

  let medicineCount = 0;

  let lastMedicine = "";

  let lastMedicineTime = "";



  for (let i = 1; i < values.length; i++) {

	const deleted = String(values[i][7]).toUpperCase();

	if (deleted === "TRUE")
		continue;

    if (values[i][1] != activeEpisode.id)
      continue;

    const row = {

      id: values[i][0],

      episodeId: values[i][1],

      dateTime: values[i][2],

      type: values[i][3],

      temperature: values[i][4],

      medicine: values[i][5],

      dose: values[i][6]

    };

    entries.push(row);



    /******************************************************
     * TEMPERATURE
     ******************************************************/

    if (row.type == "TEMP") {

      if (highest == null || row.temperature > highest.temperature)
        highest = row;

      if (lowest == null || row.temperature < lowest.temperature)
        lowest = row;

      latest = row;

    }



    /******************************************************
     * MEDICINE
     ******************************************************/

    if (row.type == "MED") {

      medicineCount++;

      lastMedicine = row.medicine;

      lastMedicineTime = row.dateTime;

    }

  }



  /******************************************************
   * SORT
   ******************************************************/

  entries.sort(function(a, b) {

    return new Date(a.dateTime) - new Date(b.dateTime);

  });




  /******************************************************
   * RECENT ACTIVITY
   ******************************************************/

  let recentActivity = [];

  const reversed = [...entries].reverse();

  for (let i = 0; i < reversed.length && i < 10; i++) {

    recentActivity.push({

      dateTime: reversed[i].dateTime,

      type: reversed[i].type,

      temperature: reversed[i].temperature,

      medicine: reversed[i].medicine,

      dose: reversed[i].dose

    });

  }




  /******************************************************
   * SUMMARY
   ******************************************************/

  return ok({

    activeEpisode: activeEpisode,

    summary: {

      highest: highest,

      lowest: lowest,

      latest: latest,

      totalReadings:

        entries.filter(x => x.type == "TEMP").length,

      medicineCount: medicineCount,

      lastMedicine: lastMedicine,

      lastMedicineTime: lastMedicineTime

    },

    graph: entries,

    table: entries,

    activity: recentActivity

  });

}

/**********************************************************************
 * ADD TEMPERATURE
 **********************************************************************/
function addTemperature(request){

  const activeEpisode = getActiveEpisode();

  if(activeEpisode==null){

    return fail("No active episode.");

  }

  const sheet = getDataSheet();

  const id = generateNextId("TMP");

  sheet.appendRow([

    id,

    activeEpisode.id,

    request.dateTime,

    "TEMP",

    request.temperature,

    "",

    "",

    false

  ]);

  return ok({

    id:id,

    message:"Temperature Added"

  });

}





/**********************************************************************
 * ADD MEDICINE
 **********************************************************************/
function addMedicine(request){

  const activeEpisode = getActiveEpisode();

  if(activeEpisode==null){

    return fail("No active episode.");

  }

  const sheet = getDataSheet();

  const id = generateNextId("MED");

  sheet.appendRow([

    id,

    activeEpisode.id,

    request.dateTime,

    "MED",

    "",

    request.medicine,

    request.dose,

    false

  ]);

  return ok({

    id:id,

    message:"Medicine Added"

  });

}





/**********************************************************************
 * DELETE ENTRY
 **********************************************************************/
function deleteEntry(request){

  const sheet = getDataSheet();

  const values = sheet.getDataRange().getValues();

  for(let i=1;i<values.length;i++){

    if(values[i][0]==request.id){

      sheet.getRange(i+1,8).setValue(true);

      return ok({

        deleted:true

      });

    }

  }

  return fail("Entry not found.");

}





/**********************************************************************
 * GET SINGLE ENTRY
 **********************************************************************/
function getEntry(id){

  const sheet = getDataSheet();

  const values = sheet.getDataRange().getValues();

  for(let i=1;i<values.length;i++){

    if(values[i][0]==id){

      return{

        id:values[i][0],

        episodeId:values[i][1],

        dateTime:values[i][2],

        type:values[i][3],

        temperature:values[i][4],

        medicine:values[i][5],

        dose:values[i][6]

      };

    }

  }

  return null;

}

/**********************************************************************
 * CREATE NEW EPISODE
 **********************************************************************/
function createEpisode(request){

  const sheet = getEpisodeSheet();

  const values = sheet.getDataRange().getValues();

  let max = 0;

  for(let i=1;i<values.length;i++){

    const id = values[i][0];

    if(!id) continue;

    const num =
      parseInt(
        id.replace("EP","")
      );

    if(num>max)
      max=num;

  }

  max++;

  const newId =
      "EP" +
      Utilities.formatString("%03d",max);

  sheet.appendRow([

    newId,

    request.episodeName,

    request.startDate,

    "",

    "Active"

  ]);

  return ok({

    episodeId:newId

  });

}





/**********************************************************************
 * END CURRENT EPISODE
 **********************************************************************/
function endEpisode(request){

  const sheet = getEpisodeSheet();

  const values =
      sheet.getDataRange().getValues();

  for(let i=1;i<values.length;i++){

    if(values[i][0]==request.episodeId){

      sheet.getRange(i+1,4)
          .setValue(request.endDate);

      sheet.getRange(i+1,5)
          .setValue("Completed");

      return ok({

        completed:true

      });

    }

  }

  return fail(

      "Episode not found."

  );

}





/**********************************************************************
 * HEALTH CHECK
 **********************************************************************/
function health(){

    return{

        status:"OK",

        version:"1.0"

    };

}





/**********************************************************************
 * TEST
 **********************************************************************/
function test(){

  Logger.log(

      getDashboard()

  );

}