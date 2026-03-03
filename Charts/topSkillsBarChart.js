// Chart for "Grafik 2" - Top Skills in Job Postings
let topSkillsData = null;
let topSkillsChartDrawn = false;

function drawTopSkillsBarChart(svgContainer, containerWidth, containerHeight, highlightMode) {
    // If chart already exists, just update the highlighting
    if (topSkillsChartDrawn) {
        updateTopSkillsHighlighting(svgContainer, highlightMode);
        return;
    }

    // First-time drawing, clear and create chart
    clearSVG(svgContainer);

    const margin = {top: 50, right: 160, bottom: 50, left: 150};
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;

    // Create a group element for the chart content
    const chartG = svgContainer.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Add chart title
    chartG.append("text")
        .attr("class", "chart-title")
        .attr("x", width / 2)
        .attr("y", -20)
        .attr("text-anchor", "middle")
        .style("font-size", "18px")
        .style("font-weight", "bold")
        .text("Meistgenannte Fähigkeiten in Stellenanzeigen");

    // Load data
    d3.json("data/d3_top_skills_jobpostings.json", function(error, rawData) {
        if (error) {
            console.error("Error loading job skills data:", error);
            chartG.append("text")
                .text("Error loading data.")
                .attr("x", width/2)
                .attr("y", height/2)
                .attr("text-anchor", "middle")
                .attr("fill", "red");
            return;
        }

        if (!rawData || rawData.length === 0 || !rawData[0]) {
            console.error("Job skills data is empty or invalid.");
            return;
        }

        // Convert object to array format
        topSkillsData = Object.entries(rawData[0]).map(([skill, count]) => ({
            skill: skill,
            count: count
        })).sort((a, b) => b.count - a.count).slice(0, 15); // Sort by count descending, only take top 15

        // Y axis is now for categories (skills)
        const y = d3.scaleBand()
            .range([0, height])
            .domain(topSkillsData.map(d => d.skill))
            .padding(0.2);

        chartG.append("g")
            .attr("class", "y-axis")
            .call(d3.axisLeft(y))
            .selectAll("text")
                .style("font-size", "12px");

        // X axis is now for values (count)
        const x = d3.scaleLinear()
            .domain([0, d3.max(topSkillsData, d => d.count) * 1.05]) // Add 5% padding
            .range([0, width]);

        chartG.append("g")
            .attr("transform", `translate(0,${height})`)
            .attr("class", "x-axis")
            .call(d3.axisBottom(x));

        // X axis label
        chartG.append("text")
            .attr("x", width / 2)
            .attr("y", height + 40)
            .attr("text-anchor", "middle")
            .style("font-size", "14px")
            .text("Anzahl Nennungen");

        // Bars - start with a neutral color
        chartG.selectAll(".bar")
            .data(topSkillsData)
            .enter()
            .append("rect")
                .attr("class", "bar")
                .attr("y", d => y(d.skill))
                .attr("height", y.bandwidth())
                .attr("fill", "#69b3a2")
                .attr("x", 0) // Start at left edge
                .attr("width", 0) // Start with width 0
                .transition()
                .duration(800)
                .attr("width", d => x(d.count))
                .delay((d, i) => i * 50);

        // Add value labels at end of bars
        chartG.selectAll(".value-label")
            .data(topSkillsData)
            .enter()
            .append("text")
                .attr("class", "value-label")
                .attr("x", d => x(d.count) + 5)
                .attr("y", d => y(d.skill) + y.bandwidth()/2)
                .attr("dy", "0.35em")
                .attr("text-anchor", "start")
                .style("font-size", "11px")
                .style("opacity", 0)
                .text(d => d.count)
                .transition()
                .duration(800)
                .style("opacity", 1)
                .delay((d, i) => i * 50 + 300);

        // Add empty legend container (will be populated by update function)
        const legend = chartG.append("g")
            .attr("class", "legend")
            .attr("transform", `translate(${width + 20}, 0)`);
            
        // Add tooltip functionality
        chartG.selectAll(".bar")
            .on("mouseover", function(d) {
                const tooltip = d3.select(".tooltip");
                tooltip.transition().duration(200).style("opacity", 1);
                tooltip.html(`<strong>${d.skill}</strong><br>Anzahl: ${d.count}`)
                    .style("left", (d3.event.pageX + 10) + "px")
                    .style("top", (d3.event.pageY - 28) + "px");
                    
                // Highlight the bar
                d3.select(this)
                    .transition()
                    .duration(200)
                    .style("opacity", 0.8)
                    .style("stroke", "#333")
                    .style("stroke-width", 2);
            })
            .on("mouseout", function() {
                const tooltip = d3.select(".tooltip");
                tooltip.transition().duration(500).style("opacity", 0);
                
                // Restore bar style
                d3.select(this)
                    .transition()
                    .duration(200)
                    .style("opacity", 1)
                    .style("stroke", "none");
            });
        
        // Set flag that chart has been drawn
        topSkillsChartDrawn = true;
        
        // // Apply initial highlighting if specified, otherwise use default state (no highlighting)
        // setTimeout(() => {
        //     updateTopSkillsHighlighting(svgContainer, highlightMode);
        // }, 8000); // FIX
    }); // Close the d3.json callback
}

// Function to update highlighting without redrawing the chart
function updateTopSkillsHighlighting(svgContainer, highlightMode) {
    // Define soft skills and technical skills for highlighting
    const softSkills = [
        "flexibilität", "teamfähigkeit", "kommunikationsfähigkeit", 
        "selbständigkeit", "motivation", "belastbarkeit", 
        "verantwortungsbewusstsein", "engagement", "zuverlässigkeit"
    ];
    
    const technicalSkills = [
        "excel", "ms-office", "sap", "word", 
    ];
    
    // Clear existing legend
    const legend = svgContainer.select(".legend");
    legend.selectAll("*").remove();
    
    if (highlightMode === 'softSkills') {
        // Apply color highlighting for soft skills
        svgContainer.selectAll(".bar")
            .transition()
            .duration(500)
            .attr("fill", d => {
                if (softSkills.includes(d.skill.toLowerCase())) return "#4a90e2"; // Blue for soft skills
                return "#cccccc"; // Gray for others
            });
        
        // Add legend for soft skills
        legend.append("rect")
            .attr("x", 0)
            .attr("y", 0)
            .attr("width", 12)
            .attr("height", 12)
            .attr("fill", "#4a90e2");
            
        legend.append("text")
            .attr("x", 20)
            .attr("y", 10)
            .text("Soft Skills")
            .style("font-size", "12px")
            .attr("alignment-baseline", "middle");
            
    } else if (highlightMode === 'technicalSkills') {
        // Apply color highlighting for technical skills
        svgContainer.selectAll(".bar")
            .transition()
            .duration(500)
            .attr("fill", d => {
                if (technicalSkills.includes(d.skill.toLowerCase())) return "#e67e22"; // Orange for technical skills
                return "#cccccc"; // Gray for others
            });
        
        // Add legend for technical skills
        legend.append("rect")
            .attr("x", 0)
            .attr("y", 0)
            .attr("width", 12)
            .attr("height", 12)
            .attr("fill", "#e67e22");
            
        legend.append("text")
            .attr("x", 20)
            .attr("y", 10)
            .text("Technical Skills")
            .style("font-size", "12px")
            .attr("alignment-baseline", "middle");
    } else {
        // Reset to default coloring
        svgContainer.selectAll(".bar")
            .transition()
            .duration(500)
            .attr("fill", "#69b3a2");
    }
}
